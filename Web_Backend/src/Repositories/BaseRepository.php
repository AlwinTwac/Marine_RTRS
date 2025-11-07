<?php

namespace MERS\Repositories;

use PDO;
use PDOException;

abstract class BaseRepository
{
    protected PDO $db;

    public function __construct(PDO $db)
    {
        $this->db = $db;
    }

    /**
     * Execute a prepared statement with parameters
     */
    protected function execute(string $sql, array $params = []): \PDOStatement
    {
        try {
            $stmt = $this->db->prepare($sql);
            $stmt->execute($params);
            return $stmt;
        } catch (PDOException $e) {
            throw new \RuntimeException("Database query failed: " . $e->getMessage(), 0, $e);
        }
    }

    /**
     * Fetch a single record
     */
    protected function fetchOne(string $sql, array $params = []): ?array
    {
        $stmt = $this->execute($sql, $params);
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        return $result ?: null;
    }

    /**
     * Fetch multiple records
     */
    protected function fetchAll(string $sql, array $params = []): array
    {
        $stmt = $this->execute($sql, $params);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    /**
     * Get the last inserted ID
     */
    protected function getLastInsertId(): string
    {
        return $this->db->lastInsertId();
    }

    /**
     * Begin transaction
     */
    protected function beginTransaction(): bool
    {
        return $this->db->beginTransaction();
    }

    /**
     * Commit transaction
     */
    protected function commit(): bool
    {
        return $this->db->commit();
    }

    /**
     * Rollback transaction
     */
    protected function rollback(): bool
    {
        return $this->db->rollBack();
    }

    /**
     * Build WHERE clause from filters
     */
    protected function buildWhereClause(array $filters): array
    {
        $conditions = [];
        $params = [];

        foreach ($filters as $field => $value) {
            if ($value !== null && $value !== '') {
                $conditions[] = "$field = :$field";
                $params[$field] = $value;
            }
        }

        $whereClause = empty($conditions) ? '' : 'WHERE ' . implode(' AND ', $conditions);
        
        return [$whereClause, $params];
    }

    /**
     * Build pagination clause
     */
    protected function buildPaginationClause(int $page = 1, int $limit = 20): array
    {
        $offset = ($page - 1) * $limit;
        return ["LIMIT $limit OFFSET $offset", ['limit' => $limit, 'offset' => $offset]];
    }
}
