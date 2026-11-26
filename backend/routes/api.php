<?php
declare(strict_types=1);

use App\Controllers\AdminController;
use App\Controllers\AuthController;
use App\Controllers\ContactController;
use App\Controllers\FavoriteController;
use App\Controllers\LookupController;
use App\Controllers\NotificationController;
use App\Controllers\ProfileController;
use App\Controllers\PropertyController;
use App\Controllers\RealtorController;
use App\Controllers\ReviewController;
use App\Controllers\UploadController;
use App\Controllers\ViewingRequestController;
use App\Middleware\AuthMiddleware as Auth;
use App\Utils\Router;

/** @var Router $router */

$auth = Auth::required();
$realtor = Auth::roles('realtor', 'admin');
$admin = Auth::roles('admin');

// ---- Авторизация
$router->post('/api/auth/register', [AuthController::class, 'register']);
$router->post('/api/auth/login', [AuthController::class, 'login']);
$router->post('/api/auth/logout', [AuthController::class, 'logout']);
$router->get('/api/auth/me', [AuthController::class, 'me']);

// ---- Профиль
$router->get('/api/profile', [ProfileController::class, 'show'], [$auth]);
$router->put('/api/profile', [ProfileController::class, 'update'], [$auth]);
$router->put('/api/profile/password', [ProfileController::class, 'changePassword'], [$auth]);
$router->get('/api/profile/history', [ProfileController::class, 'history'], [$auth]);
$router->delete('/api/profile/history', [ProfileController::class, 'clearHistory'], [$auth]);

// ---- Недвижимость
$router->get('/api/properties', [PropertyController::class, 'index']);
$router->get('/api/properties/map', [PropertyController::class, 'map']);
$router->get('/api/properties/by-ids', [PropertyController::class, 'byIds']);
$router->get('/api/properties/{id}', [PropertyController::class, 'show']);
$router->get('/api/properties/{id}/similar', [PropertyController::class, 'similar']);
$router->post('/api/properties', [PropertyController::class, 'store'], [$realtor]);
$router->put('/api/properties/{id}', [PropertyController::class, 'update'], [$realtor]);
$router->patch('/api/properties/{id}/status', [PropertyController::class, 'status'], [$realtor]);
$router->delete('/api/properties/{id}', [PropertyController::class, 'destroy'], [$realtor]);

// ---- Избранное
$router->get('/api/favorites', [FavoriteController::class, 'index'], [$auth]);
$router->get('/api/favorites/ids', [FavoriteController::class, 'ids'], [$auth]);
$router->post('/api/favorites/sync', [FavoriteController::class, 'sync'], [$auth]);
$router->post('/api/favorites/{propertyId}', [FavoriteController::class, 'store'], [$auth]);
$router->delete('/api/favorites/{propertyId}', [FavoriteController::class, 'destroy'], [$auth]);

// ---- Заявки на просмотр
$router->get('/api/viewing-requests', [ViewingRequestController::class, 'index'], [$auth]);
$router->post('/api/viewing-requests', [ViewingRequestController::class, 'store'], [$auth]);
$router->get('/api/viewing-requests/{id}', [ViewingRequestController::class, 'show'], [$auth]);
$router->patch('/api/viewing-requests/{id}/status', [ViewingRequestController::class, 'status'], [$realtor]);
$router->patch('/api/viewing-requests/{id}/cancel', [ViewingRequestController::class, 'cancel'], [$auth]);

// ---- Риелторы
$router->get('/api/realtors', [RealtorController::class, 'index']);
$router->get('/api/realtors/{id}', [RealtorController::class, 'show']);
$router->get('/api/realtor/properties', [RealtorController::class, 'properties'], [$realtor]);
$router->get('/api/realtor/statistics', [RealtorController::class, 'statistics'], [$realtor]);

// ---- Отзывы
$router->get('/api/reviews', [ReviewController::class, 'index']);
$router->post('/api/reviews', [ReviewController::class, 'store'], [$auth]);

// ---- Администрирование
$router->get('/api/admin/statistics', [AdminController::class, 'statistics'], [$admin]);
$router->get('/api/admin/users', [AdminController::class, 'users'], [$admin]);
$router->patch('/api/admin/users/{id}/status', [AdminController::class, 'userStatus'], [$admin]);
$router->patch('/api/admin/users/{id}/role', [AdminController::class, 'userRole'], [$admin]);
$router->get('/api/admin/realtors', [AdminController::class, 'realtors'], [$admin]);
$router->patch('/api/admin/realtors/{id}', [AdminController::class, 'realtorUpdate'], [$admin]);
$router->get('/api/admin/properties', [AdminController::class, 'properties'], [$admin]);
$router->patch('/api/admin/properties/{id}/moderation', [AdminController::class, 'moderation'], [$admin]);
$router->patch('/api/admin/properties/{id}/feature', [AdminController::class, 'feature'], [$admin]);
$router->get('/api/admin/property-types', [AdminController::class, 'propertyTypes'], [$admin]);
$router->post('/api/admin/property-types', [AdminController::class, 'propertyTypeStore'], [$admin]);
$router->put('/api/admin/property-types/{id}', [AdminController::class, 'propertyTypeUpdate'], [$admin]);
$router->delete('/api/admin/property-types/{id}', [AdminController::class, 'propertyTypeDelete'], [$admin]);
$router->get('/api/admin/districts', [AdminController::class, 'districts'], [$admin]);
$router->post('/api/admin/districts', [AdminController::class, 'districtStore'], [$admin]);
$router->put('/api/admin/districts/{id}', [AdminController::class, 'districtUpdate'], [$admin]);
$router->delete('/api/admin/districts/{id}', [AdminController::class, 'districtDelete'], [$admin]);
$router->get('/api/admin/settings', [AdminController::class, 'settings'], [$admin]);
$router->put('/api/admin/settings', [AdminController::class, 'settingsUpdate'], [$admin]);
$router->get('/api/admin/messages', [AdminController::class, 'messages'], [$admin]);
$router->patch('/api/admin/messages/{id}', [AdminController::class, 'messageStatus'], [$admin]);
$router->get('/api/admin/reviews', [AdminController::class, 'reviews'], [$admin]);
$router->patch('/api/admin/reviews/{id}', [AdminController::class, 'reviewPublish'], [$admin]);
$router->delete('/api/admin/reviews/{id}', [AdminController::class, 'reviewDelete'], [$admin]);

// ---- Справочники и прочее
$router->get('/api/districts', [LookupController::class, 'districts']);
$router->get('/api/property-types', [LookupController::class, 'propertyTypes']);
$router->get('/api/amenities', [LookupController::class, 'amenities']);
$router->get('/api/site', [LookupController::class, 'site']);
$router->post('/api/uploads', [UploadController::class, 'store'], [$realtor]);
$router->post('/api/uploads/avatar', [UploadController::class, 'avatar'], [$auth]);
$router->get('/api/notifications', [NotificationController::class, 'index'], [$auth]);
$router->patch('/api/notifications/read-all', [NotificationController::class, 'readAll'], [$auth]);
$router->patch('/api/notifications/{id}/read', [NotificationController::class, 'read'], [$auth]);
$router->post('/api/contact', [ContactController::class, 'store']);
