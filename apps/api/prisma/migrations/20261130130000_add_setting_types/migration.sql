DO $$ BEGIN
    CREATE TYPE "SettingType" AS ENUM ('NUMBER', 'STRING', 'BOOLEAN');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "settings"
ADD COLUMN IF NOT EXISTS "type" "SettingType" NOT NULL DEFAULT 'STRING';

ALTER TABLE "user_settings"
ADD COLUMN IF NOT EXISTS "type" "SettingType" NOT NULL DEFAULT 'STRING';

UPDATE "settings"
SET "type" = 'BOOLEAN'
WHERE "key" = 'yookassaEnabled';

UPDATE "user_settings"
SET "type" = 'BOOLEAN'
WHERE "key" = 'yookassaEnabled';
