<?php
declare(strict_types=1);

namespace App\Utils;

/**
 * Серверная валидация входных данных.
 * Правила: required, string, email, int, numeric, min:N, max:N, in:a,b, bool, date, time, phone, array, url.
 */
final class Validator
{
    private array $errors = [];
    private array $clean = [];

    private function __construct(private readonly array $data)
    {
    }

    /** @return array очищенные данные; бросает 422 при ошибках */
    public static function validate(array $data, array $rules): array
    {
        $v = new self($data);
        foreach ($rules as $field => $ruleString) {
            $v->apply($field, is_array($ruleString) ? $ruleString : explode('|', $ruleString));
        }
        if ($v->errors) {
            throw HttpException::validation($v->errors);
        }
        return $v->clean;
    }

    private function apply(string $field, array $rules): void
    {
        $present = array_key_exists($field, $this->data) && $this->data[$field] !== null && $this->data[$field] !== '';
        $value = $present ? $this->data[$field] : null;
        $isRequired = in_array('required', $rules, true);
        $nullable = in_array('nullable', $rules, true);

        if (!$present) {
            if ($isRequired) {
                $this->errors[$field] = 'Обязательное поле';
            } elseif ($nullable && array_key_exists($field, $this->data)) {
                $this->clean[$field] = null;
            }
            return;
        }

        $numeric = in_array('int', $rules, true) || in_array('numeric', $rules, true);
        foreach ($rules as $rule) {
            [$name, $arg] = array_pad(explode(':', $rule, 2), 2, null);
            $error = null;
            switch ($name) {
                case 'string':
                    if (!is_string($value) && !is_numeric($value)) {
                        $error = 'Ожидается строка';
                        break;
                    }
                    $value = trim(strip_tags((string)$value));
                    if ($value === '' && $isRequired) {
                        $error = 'Обязательное поле';
                    }
                    break;
                case 'text':
                    // Многострочный текст: теги удаляются, переносы строк сохраняются
                    $value = trim(strip_tags((string)$value));
                    break;
                case 'email':
                    $value = mb_strtolower(trim((string)$value));
                    if (!filter_var($value, FILTER_VALIDATE_EMAIL)) {
                        $error = 'Некорректный email';
                    }
                    break;
                case 'int':
                    if (filter_var($value, FILTER_VALIDATE_INT) === false) {
                        $error = 'Ожидается целое число';
                    } else {
                        $value = (int)$value;
                    }
                    break;
                case 'numeric':
                    if (!is_numeric($value)) {
                        $error = 'Ожидается число';
                    } else {
                        $value = (float)$value;
                    }
                    break;
                case 'bool':
                    $value = filter_var($value, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
                    if ($value === null) {
                        $error = 'Ожидается логическое значение';
                    }
                    break;
                case 'min':
                    if ($numeric ? $value < (float)$arg : mb_strlen((string)$value) < (int)$arg) {
                        $error = $numeric ? "Значение должно быть не меньше {$arg}" : "Минимум {$arg} символов";
                    }
                    break;
                case 'max':
                    if ($numeric ? $value > (float)$arg : mb_strlen((string)$value) > (int)$arg) {
                        $error = $numeric ? "Значение должно быть не больше {$arg}" : "Максимум {$arg} символов";
                    }
                    break;
                case 'in':
                    if (!in_array((string)$value, explode(',', (string)$arg), true)) {
                        $error = 'Недопустимое значение';
                    }
                    break;
                case 'date':
                    $d = \DateTimeImmutable::createFromFormat('!Y-m-d', (string)$value);
                    if (!$d || $d->format('Y-m-d') !== $value) {
                        $error = 'Дата должна быть в формате ГГГГ-ММ-ДД';
                    }
                    break;
                case 'time':
                    if (!preg_match('/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/', (string)$value)) {
                        $error = 'Время должно быть в формате ЧЧ:ММ';
                    } else {
                        $value = substr((string)$value, 0, 5);
                    }
                    break;
                case 'phone':
                    $digits = preg_replace('/\D+/', '', (string)$value);
                    if (strlen($digits) < 9 || strlen($digits) > 15) {
                        $error = 'Некорректный номер телефона';
                    }
                    $value = trim(strip_tags((string)$value));
                    break;
                case 'password':
                    if (mb_strlen((string)$value) < 8 || !preg_match('/[A-Za-zА-Яа-я]/u', (string)$value) || !preg_match('/\d/', (string)$value)) {
                        $error = 'Пароль должен содержать минимум 8 символов, буквы и цифры';
                    }
                    break;
                case 'array':
                    if (!is_array($value)) {
                        $error = 'Ожидается массив';
                    }
                    break;
                case 'url':
                    $s = (string)$value;
                    if (!str_starts_with($s, '/uploads/') && !filter_var($s, FILTER_VALIDATE_URL)) {
                        $error = 'Некорректная ссылка';
                    } elseif (!str_starts_with($s, '/uploads/') && !preg_match('#^https?://#i', $s)) {
                        $error = 'Разрешены только ссылки http(s)';
                    }
                    break;
            }
            if ($error !== null) {
                $this->errors[$field] = $error;
                return;
            }
        }
        $this->clean[$field] = $value;
    }
}
