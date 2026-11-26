<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Services\UploadService;
use App\Utils\Request;
use App\Utils\Response;

final class UploadController
{
    public function store(Request $request): void
    {
        $urls = (new UploadService())->storeImages($request->files());
        Response::created(array_map(fn($u) => ['url' => $u], $urls));
    }

    public function avatar(Request $request): void
    {
        $urls = (new UploadService())->storeImages($request->files());
        Response::created(['url' => $urls[0]]);
    }
}
