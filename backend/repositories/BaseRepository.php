<?php
declare(strict_types=1);

namespace App\Repositories;

use App\Utils\Database;
use PDO;

/** Общие помощники для работы с PDO (только подготовленные выражения). */
abstract class BaseRepository
{
    protected PDO $db;

    public function __construct()
    {
        $this->db = Database::connection();
    }

    protected function fetchOne(string $sql, array $params = []): ?array
    {
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        $row = $stmt->fetch();
        return $row === false ? null : $row;
    }

    protected function fetchAll(string $sql, array $params = []): array
    {
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    protected function fetchValue(string $sql, array $params = []): mixed
    {
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        $value = $stmt->fetchColumn();
        return $value === false ? null : $value;
    }

    protected function execute(string $sql, array $params = []): int
    {
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        return $stmt->rowCount();
    }

    protected function insert(string $sql, array $params = []): int
    {
        $this->execute($sql, $params);
        return (int)$this->db->lastInsertId();
    }

    /** Экранирует спецсимволы LIKE. */
    protected function like(string $value): string
    {
        return '%' . addcslashes($value, '%_\\') . '%';
    }

    /** Создаёт плейсхолдеры для IN (...) и добавляет значения в $params. */
    protected function inPlaceholders(array $values, array &$params, string $prefix): string
    {
        $keys = [];
        foreach (array_values($values) as $i => $value) {
            $key = ":{$prefix}{$i}";
            $keys[] = $key;
            $params[$key] = $value;
        }
        return implode(',', $keys);
    }

    public function transaction(callable $callback): mixed
    {
        $this->db->beginTransaction();
        try {
            $result = $callback();
            $this->db->commit();
            return $result;
        } catch (\Throwable $e) {
            $this->db->rollBack();
            throw $e;
        }
    }
}
