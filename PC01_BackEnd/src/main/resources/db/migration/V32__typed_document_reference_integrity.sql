-- Typed generated references give existing document identities real foreign keys.
-- No application-managed second identity, extra service writes or snapshot rewrites.
-- Stored keys are generated exclusively from the existing kind/id; never writable.
ALTER TABLE practice_reports ADD CONSTRAINT uk_l1_id_enrollment UNIQUE(id,enrollment_id);
ALTER TABLE activity_plans ADD CONSTRAINT uk_l2_id_enrollment UNIQUE(id,enrollment_id);
ALTER TABLE final_reports ADD CONSTRAINT uk_l3_id_enrollment UNIQUE(id,enrollment_id);
ALTER TABLE activity_evaluations ADD CONSTRAINT uk_l4_id_enrollment UNIQUE(id,enrollment_id);
ALTER TABLE practice_follow_up_reports ADD CONSTRAINT uk_l5_id_enrollment UNIQUE(id,enrollment_id);
ALTER TABLE completed_activity_records ADD CONSTRAINT uk_l6_id_enrollment UNIQUE(id,enrollment_id);
ALTER TABLE practice_document_versions
    ADD CONSTRAINT ck_version_document_kind CHECK(document_kind IN ('L1','L2','L3','L4','L5','L6'));
ALTER TABLE practice_document_versions ADD COLUMN ref_l1_id BIGINT GENERATED ALWAYS AS (CASE WHEN document_kind='L1' THEN document_id ELSE NULL END) STORED;
ALTER TABLE practice_document_versions ADD CONSTRAINT fk_version_l1_enrollment FOREIGN KEY(ref_l1_id,enrollment_id) REFERENCES practice_reports(id,enrollment_id);
ALTER TABLE practice_document_versions ADD COLUMN ref_l2_id BIGINT GENERATED ALWAYS AS (CASE WHEN document_kind='L2' THEN document_id ELSE NULL END) STORED;
ALTER TABLE practice_document_versions ADD CONSTRAINT fk_version_l2_enrollment FOREIGN KEY(ref_l2_id,enrollment_id) REFERENCES activity_plans(id,enrollment_id);
ALTER TABLE practice_document_versions ADD COLUMN ref_l3_id BIGINT GENERATED ALWAYS AS (CASE WHEN document_kind='L3' THEN document_id ELSE NULL END) STORED;
ALTER TABLE practice_document_versions ADD CONSTRAINT fk_version_l3_enrollment FOREIGN KEY(ref_l3_id,enrollment_id) REFERENCES final_reports(id,enrollment_id);
ALTER TABLE practice_document_versions ADD COLUMN ref_l4_id BIGINT GENERATED ALWAYS AS (CASE WHEN document_kind='L4' THEN document_id ELSE NULL END) STORED;
ALTER TABLE practice_document_versions ADD CONSTRAINT fk_version_l4_enrollment FOREIGN KEY(ref_l4_id,enrollment_id) REFERENCES activity_evaluations(id,enrollment_id);
ALTER TABLE practice_document_versions ADD COLUMN ref_l5_id BIGINT GENERATED ALWAYS AS (CASE WHEN document_kind='L5' THEN document_id ELSE NULL END) STORED;
ALTER TABLE practice_document_versions ADD CONSTRAINT fk_version_l5_enrollment FOREIGN KEY(ref_l5_id,enrollment_id) REFERENCES practice_follow_up_reports(id,enrollment_id);
ALTER TABLE practice_document_versions ADD COLUMN ref_l6_id BIGINT GENERATED ALWAYS AS (CASE WHEN document_kind='L6' THEN document_id ELSE NULL END) STORED;
ALTER TABLE practice_document_versions ADD CONSTRAINT fk_version_l6_enrollment FOREIGN KEY(ref_l6_id,enrollment_id) REFERENCES completed_activity_records(id,enrollment_id);
ALTER TABLE feedback_comments ADD CONSTRAINT ck_feedback_document_type CHECK(document_type IN ('PRACTICE_REPORT','ACTIVITY_PLAN','FINAL_REPORT','COMPLETED_ACTIVITY_RECORD'));
ALTER TABLE feedback_comments ADD COLUMN ref_document_1_id BIGINT GENERATED ALWAYS AS (CASE WHEN document_type='PRACTICE_REPORT' THEN document_id ELSE NULL END) STORED;
ALTER TABLE feedback_comments ADD CONSTRAINT fk_feedback_document_1 FOREIGN KEY(ref_document_1_id) REFERENCES practice_reports(id);
ALTER TABLE feedback_comments ADD COLUMN ref_document_2_id BIGINT GENERATED ALWAYS AS (CASE WHEN document_type='ACTIVITY_PLAN' THEN document_id ELSE NULL END) STORED;
ALTER TABLE feedback_comments ADD CONSTRAINT fk_feedback_document_2 FOREIGN KEY(ref_document_2_id) REFERENCES activity_plans(id);
ALTER TABLE feedback_comments ADD COLUMN ref_document_3_id BIGINT GENERATED ALWAYS AS (CASE WHEN document_type='FINAL_REPORT' THEN document_id ELSE NULL END) STORED;
ALTER TABLE feedback_comments ADD CONSTRAINT fk_feedback_document_3 FOREIGN KEY(ref_document_3_id) REFERENCES final_reports(id);
ALTER TABLE feedback_comments ADD COLUMN ref_document_4_id BIGINT GENERATED ALWAYS AS (CASE WHEN document_type='COMPLETED_ACTIVITY_RECORD' THEN document_id ELSE NULL END) STORED;
ALTER TABLE feedback_comments ADD CONSTRAINT fk_feedback_document_4 FOREIGN KEY(ref_document_4_id) REFERENCES completed_activity_records(id);
