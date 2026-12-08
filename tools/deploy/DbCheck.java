import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.DriverManager;
import java.util.Properties;

/** Lectura de metadatos. No imprime credenciales ni ejecuta DDL/DML. */
class DbCheck {
    public static void main(String[] args) throws Exception {
        var props = new Properties();
        props.setProperty("user", "_2627_PC01");
        props.setProperty("password", Files.readString(Path.of(
                System.getenv("CREDENTIALS_DIRECTORY"), "db-password")).stripTrailing());
        String host = System.getenv().getOrDefault("SGP_DB_HOST", "localhost");
        if (!host.matches("[A-Za-z0-9.-]+")) throw new IllegalArgumentException("Host MySQL inválido");
        try (var conn = DriverManager.getConnection(
                "jdbc:mysql://" + host + ":3306/_2627_PC01?characterEncoding=UTF-8&connectTimeout=5000&socketTimeout=20000", props)) {
            conn.setReadOnly(true);
            try (var stmt = conn.createStatement()) {
                var rows = stmt.executeQuery("SELECT COUNT(*) FROM information_schema.tables "
                        + "WHERE table_schema = DATABASE() AND table_type = 'BASE TABLE'");
                rows.next();
                int count = rows.getInt(1);
                System.out.println("Conexión MySQL correcta; tablas=" + count);
                if (count == 0) return;
                rows = stmt.executeQuery("SELECT COUNT(*) FROM information_schema.tables "
                        + "WHERE table_schema = DATABASE() AND table_name = 'flyway_schema_history'");
                rows.next();
                if (rows.getInt(1) == 0) {
                    throw new IllegalStateException("Base existente sin historial Flyway; revisar sin aplicar baseline automático.");
                }
                rows = stmt.executeQuery("SELECT COUNT(*) FROM flyway_schema_history WHERE success = 0");
                rows.next();
                if (rows.getInt(1) != 0) throw new IllegalStateException("Hay migraciones fallidas; no iniciar.");
                rows = stmt.executeQuery("SELECT version FROM flyway_schema_history "
                        + "WHERE version IS NOT NULL ORDER BY installed_rank DESC LIMIT 1");
                if (!rows.next() || !"32".equals(rows.getString(1))) {
                    throw new IllegalStateException("Base existente requiere revisión de migraciones; no iniciar.");
                }
                System.out.println("Esquema existente en V32. Flyway comprobará los checksums al iniciar.");
            }
        } catch (java.sql.SQLException ex) {
            // Los mensajes JDBC pueden contener detalles de conexión: mostrar solo código y estado.
            System.err.println("MySQL rechazó la comprobación; SQLState=" + ex.getSQLState()
                    + "; código=" + ex.getErrorCode());
            System.exit(1);
        }
    }
}
