/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          NormalizationUpgradeMySqlTest.java
 * @fecha         2026-12-07 00:45:13
 * @nota          Comprueba el comportamiento de los grados educativos mediante pruebas de regresión.
 */

package com.sgp.systemsgp.service;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import java.sql.*;
import static org.junit.jupiter.api.Assertions.*;

/** Real MySQL upgrade and hostile writes, only in the disposable QA instance. */
@EnabledIfEnvironmentVariable(named="SGP_MIGRATION_TEST_URL", matches="jdbc:mysql://127\\.0\\.0\\.1:.*")
class NormalizationUpgradeMySqlTest {
    private String url(String db) { return System.getenv("SGP_MIGRATION_TEST_URL").replace("/sgp_migration_test", "/"+db); }
    private Flyway flyway(String db, String target) {
        var config=Flyway.configure().dataSource(url(db),"root","").locations("classpath:db/migration");
        if(target!=null) config.target(target);
        return config.load();
    }
    private void fixture(Statement sql) throws Exception {
        new NormalizationMigrationMySqlTest().seed(sql);
        for (String query : new String[]{
            "UPDATE courses SET academic_cycle_id=901 WHERE id IN(901,902)",
            "INSERT INTO careers(id,name,code,active,deleted) VALUES(901,'Career','UPGRADE-CAREER',1,0)",
            "UPDATE academic_cycles SET career_id=901 WHERE id=901",
            "UPDATE grades SET institution_id=901 WHERE id=901",
            "INSERT INTO academic_cycles(id,name,career_id,active,deleted) VALUES(902,'Other term',901,1,0)",
            "INSERT INTO practice_photos(id,enrollment_id,student_id,course_id,uploaded_by,file_size,content_type,original_filename,data,deleted,public_token) VALUES(901,901,901,901,901,4,'image/png','original.png',X'0001FEFF',0,'original-public-token')",
            "INSERT INTO activity_plans(id,enrollment_id,student_id,course_id,educational_institution_id,deleted,director_approved,practice_tutor_approved,student_full_name,presentation,status) VALUES(901,901,901,901,901,0,0,0,'Historical name','Original historical text','DRAFT')",
            "INSERT INTO practice_document_versions(id,enrollment_id,document_kind,document_id,revision_number,actor_id,created_at,event,document_status,snapshot_json,snapshot_hash,pdf,pdf_hash) VALUES(901,901,'L2',901,1,901,NOW(6),'SAVE','DRAFT','{\"original\":true}','original-hash',X'25504446','original-pdf-hash')",
            "INSERT INTO feedback_comments(id,document_type,document_id,section_key,entry_id,review_cycle,message) VALUES(901,'ACTIVITY_PLAN',901,'presentation',0,0,'Original feedback')"
        }) sql.executeUpdate(query);
    }
    private String scalar(Statement sql,String query) throws Exception { try(var rows=sql.executeQuery(query)) { assertTrue(rows.next());return rows.getString(1); } }
    @Test void upgradePreservesContentAndEnforcesPermanentConstraints() throws Exception {
        String db="sgp_normalization_upgrade"; flyway(db,"29").migrate();
        try(var connection=DriverManager.getConnection(url(db),"root","");var sql=connection.createStatement()) {
            fixture(sql);
            var upgraded=flyway(db,null); assertEquals(3,upgraded.migrate().migrationsExecuted);
            assertEquals("32",upgraded.info().current().getVersion().toString());
            assertEquals("0001FEFF",scalar(sql,"SELECT HEX(data) FROM practice_photos WHERE id=901"));
            assertEquals("original-public-token",scalar(sql,"SELECT public_token FROM practice_photos WHERE id=901"));
            assertEquals("Historical name",scalar(sql,"SELECT student_full_name FROM activity_plans WHERE id=901"));
            assertEquals("{\"original\":true}",scalar(sql,"SELECT snapshot_json FROM practice_document_versions WHERE id=901"));
            assertEquals("25504446",scalar(sql,"SELECT HEX(pdf) FROM practice_document_versions WHERE id=901"));
            assertEquals("Original feedback",scalar(sql,"SELECT message FROM feedback_comments WHERE id=901"));
            assertEquals("901",scalar(sql,"SELECT form_id FROM student_practice_form_answers WHERE id=901"));
            for(String query:new String[]{
                "UPDATE academic_cycles SET name='Term' WHERE id=902",
                "UPDATE grades SET code='NORM-G1' WHERE id=902",
                "UPDATE enrollments SET account_id=NULL WHERE id=901",
                "UPDATE enrollments SET course_id=NULL WHERE id=901",
                "UPDATE enrollments SET practice_id=NULL WHERE id=901",
                "UPDATE enrollments SET status=NULL WHERE id=901",
                "UPDATE course_student_memberships SET active_cycle_id=NULL WHERE id=901",
                "UPDATE course_student_memberships SET active_cycle_id=902 WHERE id=901",
                "UPDATE accounts SET grade_id=902,grade_parallel_id=901 WHERE id=901",
                "UPDATE student_practice_form_answers SET form_id=902 WHERE id=901",
                "UPDATE practice_document_versions SET document_id=999999 WHERE id=901",
                "UPDATE practice_document_versions SET document_kind='L1' WHERE id=901",
                "UPDATE practice_document_versions SET document_kind='XX' WHERE id=901",
                "UPDATE feedback_comments SET document_id=999999 WHERE id=901",
                "DELETE FROM activity_plans WHERE id=901"
            }) assertThrows(SQLException.class,()->sql.executeUpdate(query),query);
            sql.executeUpdate("INSERT INTO subjects(id,name,code,course_id,academic_cycle_id,active,deleted) VALUES(902,'University subject','UPGRADE-SUBJECT',901,901,1,0)");
            assertThrows(SQLException.class,()->sql.executeUpdate("UPDATE subjects SET academic_cycle_id=902 WHERE id=902"));
            // Cross-form answers used to pass all individual foreign keys.
            sql.executeUpdate("INSERT INTO student_practice_forms(id,enrollment_id,student_id,target_account_id,target_role,status,title,deleted) VALUES(902,901,901,901,'INSTITUTIONAL_TUTOR','SENT','Other form',0)");
            sql.executeUpdate("INSERT INTO student_practice_form_questions(id,form_id,question_order,type,prompt,required) VALUES(902,902,1,'OPEN_TEXT','Other question',1)");
            assertThrows(SQLException.class,()->sql.executeUpdate("UPDATE student_practice_form_answers SET question_id=902 WHERE id=901"));
            sql.executeUpdate("INSERT INTO enrollments(id,account_id,course_id,practice_id,status) VALUES(902,901,902,902,'APPROVED')");
            assertThrows(SQLException.class,()->sql.executeUpdate("UPDATE practice_document_versions SET enrollment_id=902 WHERE id=901"));
            for(String kind:new String[]{"L1","L3","L4","L5","L6"}) {
                assertThrows(SQLException.class,()->sql.executeUpdate("UPDATE practice_document_versions SET document_kind='"+kind+"' WHERE id=901"));
            }
            for(String kind:new String[]{"PRACTICE_REPORT","ACTIVITY_PLAN","FINAL_REPORT","COMPLETED_ACTIVITY_RECORD"}) {
                assertThrows(SQLException.class,()->sql.executeUpdate("UPDATE feedback_comments SET document_type='"+kind+"',document_id=999999 WHERE id=901"));
            }
            // Optional group, inactive membership and uncoded grades remain valid.
            sql.executeUpdate("UPDATE enrollments SET course_group_id=NULL WHERE id=901");
            sql.executeUpdate("UPDATE course_student_memberships SET active=0,active_cycle_id=NULL WHERE id=901");
            sql.executeUpdate("INSERT INTO grades(name,code,active,deleted) VALUES('Optional one',NULL,1,0),('Optional two',NULL,1,0)");
            assertEquals("0",scalar(sql,"SELECT COUNT(*) FROM information_schema.columns WHERE table_schema=DATABASE() AND ((table_name='practice_photos' AND column_name IN('student_id','course_id')) OR (table_name='grade_parallels' AND column_name='name'))"));
            upgraded.validate();assertEquals(0,upgraded.migrate().migrationsExecuted);
        }
    }
    @Test void duplicateBusinessKeysStopBeforeAnyPermanentDdlOrDataChange() throws Exception {
        String db="sgp_normalization_v30_conflict";flyway(db,"29").migrate();
        try(var connection=DriverManager.getConnection(url(db),"root","");var sql=connection.createStatement()) {
            fixture(sql);
            sql.executeUpdate("INSERT INTO academic_cycles(id,name,career_id,active,deleted) VALUES(903,'Term',901,1,0)");
            assertThrows(RuntimeException.class,()->flyway(db,null).migrate());
            assertEquals("3",scalar(sql,"SELECT COUNT(*) FROM academic_cycles"));
            assertEquals("0",scalar(sql,"SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema=DATABASE() AND index_name='uk_cycle_career_name'"));
            assertEquals("0001FEFF",scalar(sql,"SELECT HEX(data) FROM practice_photos WHERE id=901"));
            assertEquals("1",scalar(sql,"SELECT COUNT(*) FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='practice_photos' AND column_name='student_id'"));
        }
    }

    private java.util.Map<String, java.util.List<String>> retainedColumns(Connection connection) throws Exception {
        var columns = new java.util.TreeMap<String, java.util.List<String>>();
        try(var sql=connection.createStatement();var rows=sql.executeQuery("SELECT table_name,column_name FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name<>'flyway_schema_history' ORDER BY table_name,ordinal_position")) {
            while(rows.next()) {
                String table=rows.getString(1), column=rows.getString(2);
                if ((table.equals("practice_photos") && java.util.Set.of("student_id","course_id").contains(column))
                        || (table.equals("grade_parallels") && column.equals("name"))
                        || (table.equals("courses") && column.equals("academic_cycle_id"))) continue;
                columns.computeIfAbsent(table, key -> new java.util.ArrayList<>()).add(column);
            }
        }
        return columns;
    }
    private java.util.Map<String, java.util.List<String>> digestRows(Connection connection, java.util.Map<String, java.util.List<String>> columns) throws Exception {
        var result = new java.util.TreeMap<String, java.util.List<String>>();
        for(var entry:columns.entrySet()) {
            var hashes=new java.util.ArrayList<String>();
            String selection=entry.getValue().stream().map(c -> "`"+c+"`").collect(java.util.stream.Collectors.joining(","));
            try(var sql=connection.createStatement();var rows=sql.executeQuery("SELECT "+selection+" FROM `"+entry.getKey()+"`")) {
                while(rows.next()) {
                    var hash=java.security.MessageDigest.getInstance("SHA-256");
                    for(int col=1;col<=entry.getValue().size();col++) {
                        byte[] value=rows.getBytes(col);
                        hash.update(java.nio.ByteBuffer.allocate(4).putInt(value==null ? -1 : value.length).array());
                        if(value!=null) hash.update(value);
                    }
                    hashes.add(java.util.HexFormat.of().formatHex(hash.digest()));
                }
            }
            java.util.Collections.sort(hashes);result.put(entry.getKey(),hashes);
        }
        return result;
    }
    @Test
    @EnabledIfEnvironmentVariable(named="SGP_MIGRATION_SNAPSHOT",matches=".+")
    void restoresPreviousBackupAndPreservesAllRetainedDataIncludingBinaryFiles() throws Exception {
        verifySnapshot("sgp_snapshot_test");
    }
    @Test
    @EnabledIfEnvironmentVariable(named="SGP_MIGRATION_CURRENT_SNAPSHOT",matches=".+")
    void restoresCurrentBackupAndChecksIdempotenceWithoutChangingAnyRetainedData() throws Exception {
        verifySnapshot("sgp_current_snapshot_test");
    }
    private void verifySnapshot(String db) throws Exception {
        try(var connection=DriverManager.getConnection(url(db),"root","");var sql=connection.createStatement()) {
            var columns=retainedColumns(connection);
            var before=digestRows(connection,columns);
            var effectiveCycles=new java.util.TreeMap<Long,Long>();
            try(var rows=sql.executeQuery("SELECT c.id,COALESCE(c.academic_cycle_id,s.academic_cycle_id) FROM courses c LEFT JOIN subjects s ON s.id=c.subject_id")) {
                while(rows.next()) effectiveCycles.put(rows.getLong(1),rows.getObject(2,Long.class));
            }
            String originalVersion=flyway(db,null).info().current().getVersion().toString();
            assertTrue(java.util.Set.of("29","32").contains(originalVersion));
            assertEquals(originalVersion.equals("29") ? 3 : 0,flyway(db,null).migrate().migrationsExecuted);
            assertEquals(before,digestRows(connection,columns),"Every retained row and binary file must be byte-for-byte equal");
            try(var rows=sql.executeQuery("SELECT id,academic_cycle_id FROM courses")) {
                while(rows.next()) assertEquals(effectiveCycles.get(rows.getLong(1)),rows.getObject(2,Long.class));
            }
            flyway(db,null).validate();
            System.out.println("Snapshot restored, validated and checked from V"+originalVersion+": "+before.size()+" tables, "+before.values().stream().mapToInt(java.util.List::size).sum()+" preserved rows");
        }
    }
}
