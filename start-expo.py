#!/usr/bin/env python3
"""
Wrapper that:
  1. Kills any stale gateway/Metro processes using PID files
  2. Starts the API gateway on port 8081 (forwards /api/* to Express on 5000, else to Metro on 8082)
  3. Starts Expo Metro on port 8082
  4. Automatically answers interactive prompts from Expo CLI
"""
import pty, os, sys, time, threading, subprocess, signal as signal_mod

DOWN_ARROW = b'\x1b[B'
ENTER = b'\r'
YES = b'y\r'

LOGIN_TRIGGER = b'recommended to log in'
PORT_TRIGGER = b'Use port'

COOLDOWN = 1.5

PID_DIR = os.path.dirname(os.path.abspath(__file__))
GATEWAY_PID = os.path.join(PID_DIR, '.gateway.pid')
METRO_PID = os.path.join(PID_DIR, '.metro.pid')


def kill_pid_file(path):
    try:
        if os.path.exists(path):
            pid = int(open(path).read().strip())
            os.kill(pid, 9)
            print(f"[start-expo] Killed PID {pid} from {os.path.basename(path)}")
    except (ProcessLookupError, ValueError, FileNotFoundError):
        pass
    try:
        os.unlink(path)
    except FileNotFoundError:
        pass


def kill_matching(pattern):
    try:
        result = subprocess.run(
            ['ps', 'aux'], capture_output=True, timeout=5
        )
        for line in result.stdout.decode().split('\n'):
            if pattern in line and 'grep' not in line and str(os.getpid()) not in line:
                parts = line.split()
                if len(parts) > 1:
                    try:
                        pid = int(parts[1])
                        os.kill(pid, 9)
                        print(f"[start-expo] Killed PID {pid} matching '{pattern}'")
                    except (ProcessLookupError, ValueError):
                        pass
    except Exception:
        pass


kill_pid_file(GATEWAY_PID)
kill_pid_file(METRO_PID)
kill_matching('api-proxy.js')
kill_matching('expo start --port 808')
kill_matching('jest-worker')

time.sleep(1)

for port in [8081, 8082]:
    try:
        result = subprocess.run(
            ['node', '-e', f'const s=require("net").createServer();s.on("error",()=>process.exit(1));s.listen({port},"0.0.0.0",()=>{{s.close();process.exit(0)}})'],
            capture_output=True, timeout=3
        )
        if result.returncode == 0:
            print(f"[start-expo] Port {port} is free")
        else:
            print(f"[start-expo] WARNING: Port {port} still in use")
    except Exception:
        pass

gateway_proc = subprocess.Popen(
    ['node', 'api-proxy.js'],
    stdout=sys.stdout,
    stderr=sys.stderr,
)

time.sleep(2)

if gateway_proc.poll() is not None:
    print(f"[start-expo] Gateway failed (exit {gateway_proc.returncode}), waiting and retrying...")
    time.sleep(3)
    gateway_proc = subprocess.Popen(
        ['node', 'api-proxy.js'],
        stdout=sys.stdout,
        stderr=sys.stderr,
    )
    time.sleep(2)
    if gateway_proc.poll() is not None:
        print(f"[start-expo] Gateway failed again. Continuing without gateway.")

master_fd, slave_fd = pty.openpty()

env = os.environ.copy()
env['TERM'] = 'xterm-256color'
env['FORCE_COLOR'] = '1'

dev_domain = env.get('REPLIT_DEV_DOMAIN', 'localhost')
env['EXPO_PACKAGER_PROXY_URL'] = f'https://{dev_domain}'
env['REACT_NATIVE_PACKAGER_HOSTNAME'] = dev_domain
env['EXPO_PUBLIC_DOMAIN'] = dev_domain

proc = subprocess.Popen(
    ['npx', 'expo', 'start', '--port', '8082', '--localhost'],
    stdin=slave_fd,
    stdout=slave_fd,
    stderr=slave_fd,
    env=env,
    close_fds=True,
)
os.close(slave_fd)

with open(METRO_PID, 'w') as f:
    f.write(str(proc.pid))

buf = b''
last_login_answer = 0.0
last_port_answer = 0.0
lock = threading.Lock()


def reader():
    global buf, last_login_answer, last_port_answer
    while True:
        try:
            chunk = os.read(master_fd, 4096)
            if not chunk:
                break
            sys.stdout.buffer.write(chunk)
            sys.stdout.buffer.flush()
            with lock:
                buf += chunk

                now = time.time()

                if LOGIN_TRIGGER in buf and (now - last_login_answer) > COOLDOWN:
                    time.sleep(0.4)
                    os.write(master_fd, DOWN_ARROW)
                    time.sleep(0.2)
                    os.write(master_fd, ENTER)
                    last_login_answer = time.time()
                    buf = b''

                elif PORT_TRIGGER in buf and (now - last_port_answer) > COOLDOWN:
                    time.sleep(0.3)
                    os.write(master_fd, YES)
                    last_port_answer = time.time()
                    buf = b''

        except OSError:
            break


t = threading.Thread(target=reader, daemon=True)
t.start()


def handle_signal(sig, frame):
    gateway_proc.kill()
    proc.kill()
    kill_matching('api-proxy.js')
    kill_matching('expo start --port 808')
    kill_matching('jest-worker')
    try:
        os.unlink(GATEWAY_PID)
    except Exception:
        pass
    try:
        os.unlink(METRO_PID)
    except Exception:
        pass
    sys.exit(0)


signal_mod.signal(signal_mod.SIGTERM, handle_signal)
signal_mod.signal(signal_mod.SIGINT, handle_signal)

proc.wait()
gateway_proc.kill()
