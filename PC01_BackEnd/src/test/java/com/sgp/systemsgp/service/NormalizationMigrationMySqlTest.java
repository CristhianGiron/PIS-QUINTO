/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          NormalizationMigrationMySqlTest.java
 * @fecha         2026-12-06 22:13:04
 * @nota          Comprueba el comportamiento de el módulo Normalization Migration My Sql Test mediante pruebas de regresión.
 */

package com.sgp.systemsgp.service;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import java.sql.*;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

/** Runs only in the disposable instance created by check-migrations-isolated.py. */
@EnabledIfEnvironmentVariable(named = "SGP_MIGRATION_TEST_URL", matches = "jdbc:mysql://127\\.0\\.0\\.1:.*")
class NormalizationMigrationMySqlTest {
    private String url(String database) {
        return System.getenv("SGP_MIGRATION_TEST_URL").replace("/sgp_migration_test", "/" + database);
    }
    private Flyway flyway(String database, String target) {
        var config = Flyway.configure().dataSource(url(database), "root", "").locations("classpath:db/migration");
        if (target != null) config.target(target);
        return config.load();
    }
    private Connection connect(String database) throws SQLException { return DriverManager.getConnection(url(database), "root", ""); }
    private long count(Statement sql, String query) throws SQLException {
        try (var rows = sql.executeQuery(query)) { assertTrue(rows.next()); return rows.getLong(1); }
    }
    void seed(Statement sql) throws SQLException {
        for (String query : List.of(
            "INSERT INTO accounts(id,username,password,deleted,enabled,locked,password_change_required) VALUES(901,'normalization-fixture','fixture',0,1,0,0)",
            "INSERT INTO courses(id,name,code,active,deleted,locked) VALUES(901,'One','NORM-ONE',1,0,0),(902,'Two','NORM-TWO',1,0,0)",
            "INSERT INTO practice_offerings(id,course_id,name,capacity,enrollment_open,created_at) VALUES(901,901,'One',10,1,NOW(6)),(902,902,'Two',10,1,NOW(6))",
            "INSERT INTO course_groups(id,course_id,name,active,deleted) VALUES(901,901,'One',1,0),(902,902,'Two',1,0)",
            "INSERT INTO enrollments(id,account_id,course_id,practice_id,course_group_id,status) VALUES(901,901,901,901,901,'APPROVED')",
            "INSERT INTO provinces(id,code,name) VALUES(901,'NORM-P1','One'),(902,'NORM-P2','Two')",
            "INSERT INTO cantons(id,code,name,province_id) VALUES(901,'NORM-C1','One',901),(902,'NORM-C2','Two',902)",
            "INSERT INTO parishes(id,code,name,canton_id) VALUES(901,'NORM-R1','One',901)",
            "INSERT INTO institutions(id,code,name,province_id,canton_id,parish_id,active,deleted,accepts_interns,agreement_active) VALUES(901,'NORM-SCHOOL','School',901,901,901,1,0,1,1)",
            "INSERT INTO grades(id,code,name,active,deleted) VALUES(901,'NORM-G1','One',1,0),(902,'NORM-G2','Two',1,0)",
            "INSERT INTO grade_parallels(id,grade_id,letter,name,active,deleted) VALUES(901,901,'A','One A',1,0)",
            "INSERT INTO subjects(id,name,code,description,grade_id,grade_parallel_id,active,deleted) VALUES(901,'Subject','NORM-S1','Original subject text',901,901,1,0)",
            "INSERT INTO academic_cycles(id,name,active,deleted) VALUES(901,'Term',1,0)",
            "INSERT INTO course_student_memberships(id,student_id,course_id,active,active_cycle_id,assigned_at) VALUES(901,901,901,1,901,NOW(6))",
            "INSERT INTO student_practice_forms(id,enrollment_id,student_id,target_account_id,target_role,status,title,description,deleted) VALUES(901,901,901,901,'INSTITUTIONAL_TUTOR','SENT','Original form','Original description',0)",
            "INSERT INTO student_practice_form_questions(id,form_id,question_order,type,prompt,required) VALUES(901,901,1,'OPEN_TEXT','Original question',1)",
            "INSERT INTO student_practice_form_responses(id,form_id,respondent_id) VALUES(901,901,901)",
            "INSERT INTO student_practice_form_answers(id,response_id,question_id,text_answer) VALUES(901,901,901,'Original student answer')"
        )) sql.executeUpdate(query);
    }
    private Map<String, Long> counts(Statement sql) throws SQLException {
        List<String> tables = new ArrayList<>();
        try (var rows = sql.executeQuery("SELECT table_name FROM information_schema.tables WHERE table_schema=DATABASE() AND table_type='BASE TABLE' AND table_name<>'flyway_schema_history'")) {
            while (rows.next()) tables.add(rows.getString(1));
        }
        Map<String,Long> result = new TreeMap<>();
        for (String table : tables) result.put(table, count(sql,"SELECT COUNT(*) FROM `"+table+"`"));
        return result;
    }
    @Test void upgradesWithoutChangingRecordsAndRejectsInconsistentWrites() throws Exception {
        String db = "sgp_normalization_valid";
        assertEquals(27, flyway(db,"27").migrate().migrationsExecuted);
        try (var connection = connect(db); var sql = connection.createStatement()) {
            seed(sql); var before = counts(sql);
            // Reproduce the installed V28 before adding the pending column widening.
            var installed = flyway(db,"28");
            assertEquals(1,installed.migrate().migrationsExecuted);
            assertEquals(557170419,installed.info().current().getChecksum());
            assertEquals(255,count(sql,"SELECT character_maximum_length FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='subjects' AND column_name='description'"));
            assertEquals(before,counts(sql));
            var upgraded = flyway(db,"29");
            assertEquals(1,upgraded.migrate().migrationsExecuted);
            assertEquals("29",upgraded.info().current().getVersion().toString());
            assertEquals(before, counts(sql));
            try (var rows = sql.executeQuery("SELECT text_answer FROM student_practice_form_answers WHERE id=901")) {
                assertTrue(rows.next()); assertEquals("Original student answer",rows.getString(1));
            }
            assertThrows(SQLException.class, () -> sql.executeUpdate("INSERT INTO student_practice_form_answers(response_id,question_id,text_answer) VALUES(901,901,'Duplicate')"));
            assertThrows(SQLException.class, () -> sql.executeUpdate("UPDATE subjects SET academic_cycle_id=901 WHERE id=901"));
            assertThrows(SQLException.class, () -> sql.executeUpdate("UPDATE subjects SET grade_id=902 WHERE id=901"));
            assertThrows(SQLException.class, () -> sql.executeUpdate("UPDATE grade_parallels SET grade_id=902 WHERE id=901"));
            assertThrows(SQLException.class, () -> sql.executeUpdate("UPDATE enrollments SET practice_id=902 WHERE id=901"));
            assertThrows(SQLException.class, () -> sql.executeUpdate("UPDATE enrollments SET course_group_id=902 WHERE id=901"));
            assertThrows(SQLException.class, () -> sql.executeUpdate("UPDATE institutions SET canton_id=902 WHERE id=901"));
            assertThrows(SQLException.class, () -> sql.executeUpdate("UPDATE institutions SET province_id=902 WHERE id=901"));
            assertThrows(SQLException.class, () -> sql.executeUpdate("UPDATE course_student_memberships SET active=0 WHERE id=901"));
            sql.executeUpdate("UPDATE course_student_memberships SET active=0,active_cycle_id=NULL WHERE id=901");
            String text = "á".repeat(800);
            try (var update = connection.prepareStatement("UPDATE subjects SET description=? WHERE id=901")) {
                update.setString(1,text); assertEquals(1,update.executeUpdate());
            }
            try (var rows=sql.executeQuery("SELECT description FROM subjects WHERE id=901")) {
                assertTrue(rows.next()); assertEquals(text,rows.getString(1));
            }
            assertEquals(500,count(sql,"SELECT character_maximum_length FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='faculties' AND column_name='description'"));
            assertEquals(500,count(sql,"SELECT character_maximum_length FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='careers' AND column_name='description'"));
            upgraded.validate(); assertEquals(0,upgraded.migrate().migrationsExecuted);
        }
    }
    @Test void conflictingAnswersStopBeforePermanentDdlAndAreNeverDeleted() throws Exception {
        String db="sgp_normalization_duplicates";
        flyway(db,"27").migrate();
        try (var connection=connect(db); var sql=connection.createStatement()) {
            seed(sql);
            sql.executeUpdate("INSERT INTO student_practice_form_answers(id,response_id,question_id,text_answer) VALUES(902,901,901,'Different answer to preserve')");
            var before=counts(sql);
            assertThrows(RuntimeException.class,()->flyway(db,null).migrate());
            assertEquals(before,counts(sql));
            assertEquals(2,count(sql,"SELECT COUNT(*) FROM student_practice_form_answers"));
            assertEquals(0,count(sql,"SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema=DATABASE() AND index_name='uk_form_answer_response_question'"));
        }
    }
    @Test void conflictingScopeStopsBeforePermanentDdlWithoutGuessingAReplacement() throws Exception {
        String db="sgp_normalization_scope";
        flyway(db,"27").migrate();
        try (var connection=connect(db); var sql=connection.createStatement()) {
            seed(sql);
            sql.executeUpdate("UPDATE subjects SET academic_cycle_id=901 WHERE id=901");
            var before=counts(sql);
            assertThrows(RuntimeException.class,()->flyway(db,null).migrate());
            assertEquals(before,counts(sql));
            assertEquals(901,count(sql,"SELECT academic_cycle_id FROM subjects WHERE id=901"));
            assertEquals(901,count(sql,"SELECT grade_parallel_id FROM subjects WHERE id=901"));
            assertEquals(0,count(sql,"SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema=DATABASE() AND index_name='uk_form_answer_response_question'"));
        }
    }
}
