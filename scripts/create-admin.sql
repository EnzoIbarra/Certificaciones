-- SQL para crear un usuario administrador
-- La contraseña es 'admin123' (debe ser reemplazada por un hash real en producción)
-- Este es solo un ejemplo, en producción usar el script de TypeScript para generar el hash correctamente

-- Verificar si el rol ADMIN existe en el enum
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'role') THEN
        CREATE TYPE "Role" AS ENUM ('ADMIN', 'CLIENT');
    END IF;
END$$;

-- Insertar usuario administrador
INSERT INTO "User" (
    "id", 
    "name", 
    "email", 
    "password", 
    "role", 
    "createdAt", 
    "updatedAt"
) VALUES (
    gen_random_uuid(), -- Genera un UUID aleatorio
    'Administrador', 
    'admin@example.com',
    -- En producción, esta contraseña debe ser un hash generado con bcrypt
    '$2a$10$mLK.rrdlvx9DCFb6Eck1t.TlltnGulepXnov3bBp5T2TloO1MYj52', -- 'admin123'
    'ADMIN',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT ("email") DO UPDATE
SET 
    "name" = EXCLUDED."name",
    "password" = EXCLUDED."password",
    "role" = EXCLUDED."role",
    "updatedAt" = CURRENT_TIMESTAMP;

-- Mensaje de confirmación
SELECT 'Usuario administrador creado o actualizado con éxito. Email: admin@example.com, Contraseña: admin123' AS "Mensaje";
