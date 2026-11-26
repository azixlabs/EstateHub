<?php
declare(strict_types=1);

namespace App\Utils;

final class Paginator
{
    /** @return array{0:int, 1:int} [page, perPage] */
    public static function fromRequest(Request $request, int $default = 12, int $max = 48): array
    {
        $page = max(1, (int)($request->query('page') ?: 1));
        $perPage = (int)($request->query('per_page') ?: $default);
        $perPage = max(1, min($max, $perPage));
        return [$page, $perPage];
    }

    public static function meta(int $total, int $page, int $perPage): array
    {
        return [
            'total' => $total,
            'page' => $page,
            'per_page' => $perPage,
            'last_page' => max(1, (int)ceil($total / $perPage)),
        ];
    }
}
