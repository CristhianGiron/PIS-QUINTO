# @institucion   Universidad Nacional de Loja
# @carrera       Pedagogía de las Ciencias Experimentales - Informática
# @asignatura    Programación Web
# @docente       Johnny H. Sánchez L.
# @proyecto      Sistema de Gestión de Prácticas (SGP)
# @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
# @file          check-migrations-isolated.py
# @fecha         2026-11-09 11:08:16
# @nota          Comprueba las migraciones en una instancia temporal y aislada de MariaDB.

"""Run migration regression against a disposable MySQL, never the application DB."""
import os, pathlib, socket, subprocess, tempfile, time, shutil

project = pathlib.Path(__file__).resolve().parents[2]
work = pathlib.Path(tempfile.mkdtemp(prefix='sgp-migrations-', dir=os.environ.get('SGP_QA_TEMP_DIR', '/var/tmp')))
server = None
build_backend = None
log = pathlib.Path(os.environ.get('SGP_QA_OUTPUT', '/tmp/sgp-migrations-mysql.log'))
try:
    # Never compile into the classes watched by a running development backend.
    source_backend = pathlib.Path(os.environ.get('SGP_MIGRATION_BACKEND', str(project/'PC01_BackEnd')))
    build_backend = work/'backend'
    shutil.copytree(source_backend, build_backend, ignore=shutil.ignore_patterns('target', '.git'))
    mysqld = shutil.which('mysqld') or '/usr/sbin/mysqld'
    with (work/'initialize.log').open('w') as output:
        initialized = subprocess.run([mysqld, '--no-defaults', '--initialize-insecure',
                                      f'--datadir={work}/data'], stdout=output, stderr=subprocess.STDOUT, timeout=60)
    if initialized.returncode:
        raise RuntimeError((work/'initialize.log').read_text())
    with socket.socket() as probe:
        probe.bind(('127.0.0.1', 0))
        port = probe.getsockname()[1]
    server = subprocess.Popen([mysqld, '--no-defaults', '--mysqlx=OFF', f'--datadir={work}/data', f'--socket={work}/server.sock', f'--port={port}', '--bind-address=127.0.0.1', '--innodb-buffer-pool-size=32M', '--performance-schema=OFF', '--max-connections=20', f'--pid-file={work}/server.pid', f'--log-error={work}/server.log'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    client = ['mysql', '--no-defaults', f'--socket={work}/server.sock', '-uroot']
    for attempt in range(100):
        if server.poll() is not None:
            raise RuntimeError((work/'server.log').read_text())
        ready = subprocess.run(client + ['-e', 'SELECT 1'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        if ready.returncode == 0: break
        time.sleep(.1)
    else: raise RuntimeError('Disposable MySQL did not start')
    subprocess.run(client + ['-e', '; '.join('CREATE DATABASE ' + name + ' CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci' for name in ['sgp_migration_test', 'sgp_migration_boot_test', 'sgp_migration_legacy_test', 'sgp_normalization_valid', 'sgp_normalization_duplicates', 'sgp_normalization_scope', 'sgp_normalization_v30_conflict', 'sgp_snapshot_test', 'sgp_current_snapshot_test', 'sgp_normalization_upgrade'])], check=True)
    snapshot = os.environ.get('SGP_MIGRATION_SNAPSHOT')
    if snapshot:
        with pathlib.Path(snapshot).open('rb') as source:
            subprocess.run(client + ['sgp_snapshot_test'], stdin=source, check=True, timeout=90)
    current_snapshot = os.environ.get('SGP_MIGRATION_CURRENT_SNAPSHOT')
    if current_snapshot:
        with pathlib.Path(current_snapshot).open('rb') as source:
            subprocess.run(client + ['sgp_current_snapshot_test'], stdin=source, check=True, timeout=90)
    env = dict(os.environ, SGP_MIGRATION_TEST_URL=f'jdbc:mysql://127.0.0.1:{port}/sgp_migration_test?sslMode=DISABLED&allowPublicKeyRetrieval=true&connectTimeout=5000&socketTimeout=180000',
               MAVEN_OPTS=os.environ.get('MAVEN_OPTS', '') + ' -Xmx160m -XX:ActiveProcessorCount=2')
    log.parent.mkdir(parents=True, exist_ok=True)
    with log.open('w') as output:
        result = subprocess.run(['./mvnw', '-q', 'clean', '-DargLine=-Xmx256m -XX:ActiveProcessorCount=2', '-Dtest=' + os.environ.get('SGP_MIGRATION_TESTS', 'MigrationChainMySqlTest,NormalizationMigrationMySqlTest,NormalizationUpgradeMySqlTest'), 'test'], cwd=build_backend, env=env, stdout=output, stderr=subprocess.STDOUT, timeout=int(os.environ.get('SGP_MIGRATION_TIMEOUT', '900')))
    print(f'MySQL isolated migration test exit={result.returncode}; evidence: {log}')
    raise SystemExit(result.returncode)
finally:
    if build_backend is not None and (build_backend/'target/surefire-reports').exists():
        shutil.copytree(build_backend/'target/surefire-reports', log.with_suffix('.reports'), dirs_exist_ok=True)
    if server is not None and server.poll() is None:
        # Shut down over the isolated socket: sandbox PID namespaces may not
        # allow signalling the server PID returned by the process launcher.
        subprocess.run(['mysqladmin', '--no-defaults', f'--socket={work}/server.sock', '-uroot', 'shutdown'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=15)
        try: server.wait(timeout=15)
        except subprocess.TimeoutExpired:
            raise RuntimeError(f'Temporary server did not stop; retained {work}')
    shutil.rmtree(work)
