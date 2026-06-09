<?php

namespace Database\Seeders;

use App\Models\{Branch, Currency, User, ProductCategory, Supplier};
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class InitialDataSeeder extends Seeder
{
    public function run(): void
    {
        // ── العملات ──────────────────────────────────────────
        $egp = Currency::create(['code' => 'EGP', 'name' => 'جنيه مصري', 'rate_to_egp' => 1,     'is_base' => true]);
        $usd = Currency::create(['code' => 'USD', 'name' => 'دولار أمريكي', 'rate_to_egp' => 48]);
        $eur = Currency::create(['code' => 'EUR', 'name' => 'يورو', 'rate_to_egp' => 52]);

        // ── الفروع ───────────────────────────────────────────
        $branch1   = Branch::create(['name' => 'فرع عزبة',    'type' => 'branch',    'is_active' => true]);
        Branch::create(['name' => 'فرع خارجي',   'type' => 'branch',    'is_active' => true]);
        Branch::create(['name' => 'محل الشناوي', 'type' => 'branch', 'is_active' => true]);
        $warehouse = Branch::create(['name' => 'المخزن الرئيسي','type'=> 'warehouse', 'is_active' => true]);

        // ── المستخدمون ───────────────────────────────────────
        User::create([
            'name'      => 'مدير النظام',
            'email'     => 'admin@mo.local',
            'username'  => 'admin',
            'password'  => Hash::make('Admin@12345'),
            'role'      => 'admin',
            'branch_id' => null,
        ]);

        User::create([
            'name'      => 'كاشير فرع 1',
            'email'     => 'cashier1@mo.local',
            'username'  => 'cashier1',
            'password'  => Hash::make('Cashier@1'),
            'role'      => 'cashier',
            'branch_id' => $branch1->id,
        ]);

        // ── فئات المنتجات ────────────────────────────────────
        $perfumes  = ProductCategory::create(['name' => 'عطور']);
        $bukhoor   = ProductCategory::create(['name' => 'بخور']);
        $oils      = ProductCategory::create(['name' => 'زيوت عطرية']);
        $sprays    = ProductCategory::create(['name' => 'سبراي وديو']);
        $creams    = ProductCategory::create(['name' => 'كريمات وصابون']);

        // فئات فرعية
        ProductCategory::create(['name' => 'عطور رجالي',  'parent_id' => $perfumes->id]);
        ProductCategory::create(['name' => 'عطور نسائي',  'parent_id' => $perfumes->id]);
        ProductCategory::create(['name' => 'عطور مشترك',  'parent_id' => $perfumes->id]);

        // ── الموردون (من ملف ذمم.xlsx) ───────────────────────
        $suppliers = [
            ['name' => 'شركة طيبة (لوزي/لوتس)', 'currency_id' => $egp->id],
            ['name' => 'محمد سعد بخور',           'currency_id' => $egp->id],
            ['name' => 'محسن مطاوع',              'currency_id' => $egp->id],
            ['name' => 'حسن جنة العطور',          'currency_id' => $egp->id],
            ['name' => 'محمود الهدي',             'currency_id' => $egp->id],
            ['name' => 'الحرم',                   'currency_id' => $egp->id],
            ['name' => 'ذاميش',                   'currency_id' => $eur->id],
            ['name' => 'خالد الإسكندرية',         'currency_id' => $egp->id],
            ['name' => 'APA',                     'currency_id' => $usd->id],
            ['name' => 'IBRA',                    'currency_id' => $usd->id],
            ['name' => 'General',                 'currency_id' => $usd->id],
        ];

        foreach ($suppliers as $s) {
            Supplier::create($s);
        }

        $this->command->info('✅ تم تهيئة البيانات الأساسية بنجاح');
        $this->command->info('   المستخدم: admin / كلمة المرور: Admin@12345');
    }
}
