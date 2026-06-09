<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;

class ImportLegacyExcelCommand extends Command
{
    protected $signature = 'import:legacy-excel
                            {--source=d:\system mo7asba : مسار مجلد ملفات Excel}
                            {--password=MM148200 : كلمة مرور الملفات}
                            {--max-expense-rows=3000 : أقصى عدد صفوف مصاريف}
                            {--max-withdrawal-rows=3000 : أقصى عدد صفوف مسحوبات}
                            {--skip-warehouse : تخطي استيراد المخزن (بطيء)}
                            {--fresh : تشغيل migrate:fresh --seed قبل الاستيراد}';

    protected $description = 'استيراد العملاء والموردين والمخزون والمصاريف من ملفات Excel القديمة';

    public function handle(): int
    {
        if ($this->option('fresh')) {
            $this->call('migrate:fresh', ['--seed' => true, '--force' => true]);
        }

        $source = $this->option('source');
        if (! is_dir($source)) {
            $this->error("المجلد غير موجود: {$source}");

            return self::FAILURE;
        }

        $required = ['عملاء.xlsx', 'ذمم.xlsx', 'حسابات.xlsx', 'مخازن.xlsx'];
        foreach ($required as $file) {
            if (! file_exists($source.DIRECTORY_SEPARATOR.$file)) {
                $this->error("الملف مفقود: {$file}");

                return self::FAILURE;
            }
        }

        $dbPath = database_path('database.sqlite');
        if (! file_exists($dbPath)) {
            $this->error('قاعدة SQLite غير موجودة. شغّل: php artisan migrate --seed');

            return self::FAILURE;
        }

        $script = base_path('scripts/import_legacy_data.py');
        if (! File::exists($script)) {
            $this->error('سكربت الاستيراد غير موجود: scripts/import_legacy_data.py');

            return self::FAILURE;
        }

        $python = $this->findPython();
        if ($python === null) {
            $this->error('لم يتم العثور على Python. ثبّت Python 3 وشغّل: pip install -r scripts/requirements-import.txt');

            return self::FAILURE;
        }

        $this->info('بدء الاستيراد من Excel (قد يستغرق عدة دقائق)...');

        $cmd = array_filter([
            $python,
            $script,
            '--db', $dbPath,
            '--source', $source,
            '--password', $this->option('password'),
            '--max-expense-rows', (string) $this->option('max-expense-rows'),
            '--max-withdrawal-rows', (string) $this->option('max-withdrawal-rows'),
            $this->option('skip-warehouse') ? '--skip-warehouse' : null,
        ]);

        $process = new \Symfony\Component\Process\Process($cmd, base_path(), null, null, 3600);
        $process->run(function ($type, $buffer) {
            $this->output->write($buffer);
        });

        if (! $process->isSuccessful()) {
            $this->error('فشل الاستيراد. تأكد من: pip install msoffcrypto-tool openpyxl');

            return self::FAILURE;
        }

        $this->newLine();
        $this->info('اكتمل الاستيراد بنجاح.');

        return self::SUCCESS;
    }

    private function findPython(): ?string
    {
        foreach (['python', 'python3', 'py'] as $bin) {
            $process = new \Symfony\Component\Process\Process([$bin, '--version']);
            $process->run();
            if ($process->isSuccessful()) {
                return $bin;
            }
        }

        return null;
    }
}
