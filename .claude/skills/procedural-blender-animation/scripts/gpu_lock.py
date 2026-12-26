"""Share one GPU (or any machine resource) between agents. The lock is released when the command ends, fails, times out or is interrupted.
python gpu_lock.py run --lock LOCKFILE --role NAME [--wait 540] [--timeout 0] [--min-free-mb 0] -- COMMAND ...
python gpu_lock.py status --lock LOCKFILE
A lock whose process no longer exists is reported stale and taken over. Exit 75 = resource still busy after --wait. Never kills a program it did not start."""
import argparse, json, os, shutil, subprocess, sys, time


def alive(pid):
    if os.name == 'nt':                                             # os.kill(pid, 0) is not a harmless probe on Windows
        import ctypes; from ctypes import wintypes
        k = ctypes.WinDLL('kernel32', use_last_error=True); k.OpenProcess.restype = wintypes.HANDLE; h = k.OpenProcess(0x1000, False, pid)
        if not h: return ctypes.get_last_error() == 5
        c = wintypes.DWORD(); ok = k.GetExitCodeProcess(wintypes.HANDLE(h), ctypes.byref(c)); k.CloseHandle(wintypes.HANDLE(h)); return bool(ok) and c.value == 259
    try: os.kill(pid, 0); return True
    except ProcessLookupError: return False
    except PermissionError: return True


def read(lock):
    try:
        with open(lock, encoding='utf-8') as f: return json.load(f)
    except FileNotFoundError: return None
    except (ValueError, OSError): return {'role': '?', 'pid': 0, 'since': '?'}


def free_mb():
    if not shutil.which('nvidia-smi'): return None
    q = subprocess.run(['nvidia-smi', '--query-gpu=memory.free', '--format=csv,noheader,nounits'], capture_output=True, text=True); v = [int(x) for x in q.stdout.split() if x.isdigit()]; return max(v) if v else None


def take(lock, role):
    old = read(lock)
    if old:
        if old['pid'] == 0 and time.time() - os.path.getmtime(lock) < 5: return False      # another process is writing it
        if alive(old['pid']) and old['pid']: return False
        print(f"STALE lock of {old['role']} (process {old['pid']} gone), taken over", flush=True)
        try: os.unlink(lock)
        except FileNotFoundError: pass
    try: fd = os.open(lock, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
    except (FileExistsError, PermissionError): return False
    with os.fdopen(fd, 'w', encoding='utf-8') as f: json.dump({'role': role, 'pid': os.getpid(), 'since': time.strftime('%Y-%m-%d %H:%M:%S')}, f)
    return True


def job_for(child):
    """Windows: put the command in a job object, so every process it starts dies with it, even when the parent link is lost (POSIX shells do that)."""
    if os.name != 'nt': return None
    import ctypes; from ctypes import wintypes as w
    class Basic(ctypes.Structure): _fields_ = [('a', ctypes.c_int64), ('b', ctypes.c_int64), ('flags', w.DWORD), ('c', ctypes.c_size_t), ('d', ctypes.c_size_t), ('e', w.DWORD), ('f', ctypes.c_size_t), ('g', w.DWORD), ('h', w.DWORD)]
    class Extended(ctypes.Structure): _fields_ = [('basic', Basic), ('io', ctypes.c_uint64 * 6), ('m', ctypes.c_size_t * 4)]
    k = ctypes.WinDLL('kernel32', use_last_error=True); k.CreateJobObjectW.restype = w.HANDLE; k.CreateJobObjectW.argtypes = [ctypes.c_void_p, w.LPCWSTR]; k.SetInformationJobObject.argtypes = [w.HANDLE, ctypes.c_int, ctypes.c_void_p, w.DWORD]
    k.AssignProcessToJobObject.argtypes = [w.HANDLE, w.HANDLE]; k.TerminateJobObject.argtypes = [w.HANDLE, w.UINT]; job = k.CreateJobObjectW(None, None); info = Extended(); info.basic.flags = 0x2000      # kill on close
    ok = job and k.SetInformationJobObject(job, 9, ctypes.byref(info), ctypes.sizeof(info)) and k.AssignProcessToJobObject(job, int(child._handle))
    if not ok: print('WARNING: no job object, children of the command may survive a timeout', flush=True); return None
    return lambda: k.TerminateJobObject(job, 1)


def start(cmd):
    """Windows: start suspended, join the job, then resume. Joining after the start would miss the processes already launched."""
    if os.name != 'nt': return subprocess.Popen(cmd, start_new_session=True), None
    import ctypes
    child = subprocess.Popen(cmd, creationflags=0x4)
    try: end_job = job_for(child)
    finally: ctypes.WinDLL('ntdll').NtResumeProcess(ctypes.c_void_p(int(child._handle)))
    return child, end_job


def stop_tree(child, end_job):
    """only the command started here, with its own children (a shell may have launched the renderer)"""
    if end_job: end_job()
    elif os.name == 'nt': subprocess.run(['taskkill', '/T', '/F', '/PID', str(child.pid)], capture_output=True)
    else:
        import signal
        try: os.killpg(child.pid, signal.SIGKILL)
        except ProcessLookupError: pass
    child.wait()


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); p.add_argument('mode', choices=['run', 'status']); p.add_argument('--lock', required=True); p.add_argument('--role', default='agent')
    p.add_argument('--wait', type=float, default=540); p.add_argument('--timeout', type=float, default=0); p.add_argument('--min-free-mb', type=int, default=0); argv = sys.argv[1:]; cut = argv.index('--') if '--' in argv else len(argv)
    a = p.parse_args(argv[:cut]); cmd = argv[cut + 1:]
    if a.mode == 'status':
        o = read(a.lock); print('free' if not o else f"{'held' if alive(o['pid']) else 'STALE'} by {o['role']} since {o['since']} (process {o['pid']})", '| free GPU memory MB:', free_mb()); return 0
    if not cmd: p.error('no command after --')
    end = time.time() + a.wait
    while True:
        m = free_mb() if a.min_free_mb else None; enough = m is None or m >= a.min_free_mb
        if enough and take(a.lock, a.role): break
        if time.time() > end:
            o = read(a.lock); print('BUSY:', f"held by {o['role']} since {o['since']}" if o else f'only {m} MB free on the GPU, another program is using it', flush=True); return 75
        time.sleep(min(2, max(.1, a.wait / 20)))
    child = end_job = None
    try:
        child, end_job = start(cmd); return child.wait(a.timeout or None)
    except subprocess.TimeoutExpired: print(f'TIMEOUT after {a.timeout:.0f}s, command stopped', flush=True); return 124
    except FileNotFoundError as e: print(e, file=sys.stderr); return 127
    finally:
        if child and child.poll() is None: stop_tree(child, end_job)
        o = read(a.lock)
        if o and o['pid'] == os.getpid(): os.unlink(a.lock)


if __name__ == '__main__': raise SystemExit(main())
