CREATE SCHEMA university_archive;
REVOKE ALL ON SCHEMA university_archive FROM PUBLIC;

CREATE TABLE university_archive.completions (
    id text PRIMARY KEY,
    completed_at timestamptz NOT NULL,
    answers jsonb NOT NULL CHECK (jsonb_typeof(answers) = 'object' AND NOT (answers ? 'name'))
);
REVOKE ALL ON university_archive.completions FROM PUBLIC;
ALTER TABLE university_archive.completions ENABLE ROW LEVEL SECURITY;
