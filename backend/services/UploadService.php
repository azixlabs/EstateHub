<?php
declare(strict_types=1);

namespace App\Services;

use App\Utils\HttpException;
use finfo;

/** Безопасная загрузка изображений: проверка MIME по содержимому, размера и разрешения. */
final class UploadService
{
    public const ALLOWED = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
    private const MAX_FILES = 12;

    private int $maxBytes;
    private string $dir;

    public function __construct()
    {
        $config = require dirname(__DIR__) . '/config/app.php';
        $this->maxBytes = (int)$config['upload_max_bytes'];
        $this->dir = $config['upload_dir'];
    }

    /** Нормализует $_FILES['files'] (множественная загрузка) и $_FILES['file']. */
    private function normalize(array $files): array
    {
        $list = [];
        foreach (['files', 'file'] as $key) {
            if (!isset($files[$key])) {
                continue;
            }
            $f = $files[$key];
            if (is_array($f['name'])) {
                foreach ($f['name'] as $i => $name) {
                    $list[] = ['name' => $name, 'tmp_name' => $f['tmp_name'][$i], 'error' => $f['error'][$i], 'size' => $f['size'][$i]];
                }
            } else {
                $list[] = $f;
            }
        }
        return $list;
    }

    /** @return string[] относительные URL загруженных файлов */
    public function storeImages(array $files): array
    {
        $list = $this->normalize($files);
        if (!$list) {
            throw HttpException::validation(['files' => 'Выберите хотя бы одно изображение']);
        }
        if (count($list) > self::MAX_FILES) {
            throw HttpException::validation(['files' => 'За один раз можно загрузить не более ' . self::MAX_FILES . ' файлов']);
        }
        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $validated = [];
        foreach ($list as $file) {
            $name = htmlspecialchars((string)$file['name'], ENT_QUOTES);
            if ((int)$file['error'] !== UPLOAD_ERR_OK) {
                $msg = in_array((int)$file['error'], [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true)
                    ? "Файл {$name} превышает допустимый размер" : "Не удалось загрузить файл {$name}";
                throw HttpException::validation(['files' => $msg]);
            }
            if ((int)$file['size'] > $this->maxBytes) {
                throw HttpException::validation(['files' => "Файл {$name} больше " . round($this->maxBytes / 1048576) . ' МБ']);
            }
            if (!is_uploaded_file($file['tmp_name']) && PHP_SAPI !== 'cli') {
                throw HttpException::badRequest('Некорректная загрузка файла');
            }
            $mime = $finfo->file($file['tmp_name']);
            if (!isset(self::ALLOWED[$mime])) {
                throw HttpException::validation(['files' => "Файл {$name}: разрешены только JPEG, PNG и WebP"]);
            }
            $size = @getimagesize($file['tmp_name']);
            if ($size === false || $size[0] < 200 || $size[1] < 150 || $size[0] > 8000 || $size[1] > 8000) {
                throw HttpException::validation(['files' => "Файл {$name}: изображение должно быть от 200×150 до 8000×8000 пикселей"]);
            }
            $validated[] = [$file['tmp_name'], self::ALLOWED[$mime]];
        }

        if (!is_dir($this->dir) && !mkdir($this->dir, 0755, true) && !is_dir($this->dir)) {
            throw new HttpException(500, 'Каталог загрузок недоступен');
        }
        $urls = [];
        foreach ($validated as [$tmp, $ext]) {
            $filename = bin2hex(random_bytes(16)) . '.' . $ext;
            $target = $this->dir . '/' . $filename;
            $moved = is_uploaded_file($tmp) ? move_uploaded_file($tmp, $target) : rename($tmp, $target);
            if (!$moved) {
                throw new HttpException(500, 'Не удалось сохранить файл');
            }
            @chmod($target, 0644);
            $urls[] = '/uploads/' . $filename;
        }
        return $urls;
    }

    /** Отдаёт загруженный файл (GET /uploads/{name}). */
    public function serve(string $filename): never
    {
        if (!preg_match('/^[a-f0-9]{32}\.(jpg|png|webp)$/', $filename, $m)) {
            throw HttpException::notFound('Файл не найден');
        }
        $path = $this->dir . '/' . $filename;
        if (!is_file($path)) {
            throw HttpException::notFound('Файл не найден');
        }
        $mime = array_search($m[1], self::ALLOWED, true);
        header('Content-Type: ' . $mime);
        header('Content-Length: ' . filesize($path));
        header('Cache-Control: public, max-age=31536000, immutable');
        header('X-Content-Type-Options: nosniff');
        readfile($path);
        exit;
    }
}
