<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <title>Laporan Statistik Platform InternTrack</title>
    <style>
        @page {
            margin: 32px 36px;
        }

        body {
            font-family: Helvetica, Arial, sans-serif;
            font-size: 11px;
            line-height: 1.45;
            color: #181D31;
        }

        .header {
            border-bottom: 2px solid #181D31;
            padding-bottom: 12px;
            margin-bottom: 18px;
        }

        .brand {
            font-size: 20px;
            font-weight: bold;
            color: #181D31;
        }

        .title {
            margin-top: 4px;
            font-size: 13px;
            font-weight: bold;
            color: #4F6E68;
        }

        .meta {
            margin-top: 8px;
            font-size: 10px;
            color: #59616B;
        }

        .summary {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 18px;
        }

        .summary td {
            width: 25%;
            border: 1px solid #D8D0BB;
            background-color: #F0E9D2;
            padding: 8px 10px;
            text-align: center;
        }

        .summary .summary-label {
            font-size: 9px;
            text-transform: uppercase;
            letter-spacing: 0.4px;
            color: #59616B;
        }

        .summary .summary-value {
            margin-top: 3px;
            font-size: 16px;
            font-weight: bold;
            color: #181D31;
        }

        .section {
            margin-bottom: 16px;
            page-break-inside: avoid;
        }

        .section-title {
            font-size: 12px;
            font-weight: bold;
            color: #181D31;
            margin-bottom: 6px;
        }

        table.data {
            width: 100%;
            border-collapse: collapse;
        }

        table.data th,
        table.data td {
            border: 1px solid #D8D0BB;
            padding: 5px 8px;
            text-align: left;
        }

        table.data th {
            background-color: #181D31;
            color: #F0E9D2;
            font-size: 10px;
            text-transform: uppercase;
            letter-spacing: 0.3px;
        }

        table.data td.number,
        table.data th.number {
            text-align: right;
            width: 90px;
        }

        table.data tr.total td {
            background-color: #E6DDC4;
            font-weight: bold;
        }

        .note {
            margin-top: 18px;
            border: 1px solid #D8D0BB;
            background-color: #F0E9D2;
            padding: 8px 10px;
            font-size: 9px;
            color: #59616B;
        }
    </style>
</head>
<body>
    @php
        $sections = [
            [
                'title' => '1. Pengguna Berdasarkan Peran',
                'total_label' => 'Total Pengguna',
                'labels' => [
                    'student' => 'Student',
                    'company' => 'Company',
                    'admin' => 'Admin',
                ],
                'values' => $statistics['users'],
            ],
            [
                'title' => '2. Perusahaan Berdasarkan Status Verifikasi',
                'total_label' => 'Total Perusahaan',
                'labels' => [
                    'pending' => 'Pending',
                    'approved' => 'Approved',
                    'rejected' => 'Rejected',
                ],
                'values' => $statistics['companies'],
            ],
            [
                'title' => '3. Lowongan Berdasarkan Status',
                'total_label' => 'Total Lowongan',
                'labels' => [
                    'draft' => 'Draft',
                    'published' => 'Published',
                    'closed' => 'Closed',
                ],
                'values' => $statistics['jobs'],
            ],
            [
                'title' => '4. Lamaran Berdasarkan Status',
                'total_label' => 'Total Lamaran',
                'labels' => [
                    'submitted' => 'Submitted',
                    'reviewing' => 'Reviewing',
                    'shortlisted' => 'Shortlisted',
                    'interview' => 'Interview',
                    'accepted' => 'Accepted',
                    'rejected' => 'Rejected',
                    'withdrawn' => 'Withdrawn',
                ],
                'values' => $statistics['applications'],
            ],
        ];

        $summary = [
            ['label' => 'Total Pengguna', 'value' => array_sum($statistics['users'])],
            ['label' => 'Total Perusahaan', 'value' => array_sum($statistics['companies'])],
            ['label' => 'Total Lowongan', 'value' => array_sum($statistics['jobs'])],
            ['label' => 'Total Lamaran', 'value' => array_sum($statistics['applications'])],
        ];
    @endphp

    <div class="header">
        <div class="brand">InternTrack</div>
        <div class="title">Laporan Statistik Platform Manajemen Magang &amp; Rekrutmen</div>
        <div class="meta">Dibuat: {{ $generatedAt->format('d-m-Y H:i') }} WIB</div>
    </div>

    <table class="summary">
        <tr>
            @foreach ($summary as $item)
                <td>
                    <div class="summary-label">{{ $item['label'] }}</div>
                    <div class="summary-value">{{ $item['value'] }}</div>
                </td>
            @endforeach
        </tr>
    </table>

    @foreach ($sections as $section)
        <div class="section">
            <div class="section-title">{{ $section['title'] }}</div>
            <table class="data">
                <thead>
                    <tr>
                        <th>Kategori</th>
                        <th class="number">Jumlah</th>
                    </tr>
                </thead>
                <tbody>
                    @foreach ($section['labels'] as $key => $label)
                        <tr>
                            <td>{{ $label }}</td>
                            <td class="number">{{ $section['values'][$key] ?? 0 }}</td>
                        </tr>
                    @endforeach
                    <tr class="total">
                        <td>{{ $section['total_label'] }}</td>
                        <td class="number">{{ array_sum($section['values']) }}</td>
                    </tr>
                </tbody>
            </table>
        </div>
    @endforeach

    <div class="note">
        Dokumen ini hanya memuat data agregat statistik platform (FR-25, FR-29) dan tidak
        memuat data pribadi pengguna maupun berkas CV pelamar.
    </div>
</body>
</html>
