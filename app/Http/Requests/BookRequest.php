<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class BookRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();
        if (! $user) {
            return false;
        }

        if ($this->isMethod('post')) {
            return $user->hasAccountPermission('add books');
        }

        if ($this->isMethod('put') || $this->isMethod('patch')) {
            return $user->hasAccountPermission('edit books');
        }

        return true;
    }

    /**
     * @return array<string, string|array>
     */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'author' => ['required', 'string', 'max:255'],
            'category' => ['required', 'string', 'max:100'],
            'borrow_fee' => ['required', 'numeric', 'min:0'],
            'qty' => ['required', 'integer', 'min:0'],
            'status' => ['required', 'in:Available,Borrowed,Overdue,Reserved,Out of Stock'],
            'image' => ['nullable', 'image', 'mimes:jpeg,jpg,png,webp', 'max:5120'],
        ];
    }

    public function messages(): array
    {
        return [
            'title.required' => 'Please enter the book title.',
            'author.required' => 'Please enter the author name.',
            'category.required' => 'Please select a category.',
            'borrow_fee.required' => 'Please enter the borrow fee.',
            'borrow_fee.numeric' => 'Borrow fee must be a valid number.',
            'qty.required' => 'Please enter the available copies.',
            'qty.integer' => 'Quantity must be a whole number.',
            'status.required' => 'Please select a status.',
            'status.in' => 'Status must be Available, Borrowed, Overdue, Reserved, or Out of Stock.',
        ];
    }
}
