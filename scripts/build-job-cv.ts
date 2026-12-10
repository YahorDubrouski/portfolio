/**
 * Renders one local job CV to HTML + PDF under .local/cv/jobs/<slug>/.
 * The profile is not registered in src/data/cv/registry.ts, so it is not on the site.
 *
 * Usage: npm run cv:build-job -- alignerr-devops-iac
 */
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { chromium, type Page } from '@playwright/test';

import type { CvDocument } from '../src/data/cv/types';
import { displayName } from '../src/data/cv/utils/formatters';
import { prepareCvPageForPdf } from './cv-pdf-prepare';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const previewPagePath = path.join(rootDir, 'src/pages/cv-job-preview.astro');
const port = Number(process.env.CV_JOB_PORT ?? 4321);
const origin = `http://127.0.0.1:${port}`;
const previewUrl = `${origin}/cv-job-preview`;

/** Send-ready name: "Yahor Dubrouski - DevOps IaC Engineer.pdf". No template name. */
export function jobCvBasename(profile: CvDocument): string {
    const person = displayName(profile.name.first, profile.name.last);
    const role = profile.roleTitle
        .replace(/&/g, ' ')
        .replace(/[\\/:*?"<>|]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    return `${person} - ${role}`;
}

async function removeStaleExports(jobDir: string, basename: string): Promise<void> {
    const entries = await readdir(jobDir);

    await Promise.all(
        entries.map(async (name) => {
            if (!/\.(pdf|html)$/i.test(name)) {
                return;
            }
            if (name === `${basename}.pdf` || name === `${basename}.html`) {
                return;
            }
            await rm(path.join(jobDir, name), { force: true });
        }),
    );
}

function assertSlug(slug: string): void {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
        throw new Error(`Invalid job slug: ${slug}`);
    }
}

async function isReachable(url: string): Promise<boolean> {
    try {
        const response = await fetch(url);
        return response.status < 500;
    } catch {
        return false;
    }
}

async function waitForCv(url: string, timeoutMs = 90_000): Promise<void> {
    const started = Date.now();

    while (Date.now() - started < timeoutMs) {
        try {
            const response = await fetch(url);
            if (response.ok) {
                const html = await response.text();
                if (html.includes('id="cv-document"')) {
                    return;
                }
            }
        } catch {
            // Dev server not ready yet
        }

        await new Promise((resolve) => setTimeout(resolve, 500));
    }

    throw new Error(`Job CV preview did not render within ${timeoutMs}ms: ${url}`);
}

function startDevServer(): ChildProcess {
    return spawn('npm', ['run', 'dev', '--', '--host', '127.0.0.1', '--port', String(port)], {
        cwd: rootDir,
        stdio: 'pipe',
        shell: true,
    });
}

function previewPageSource(slug: string): string {
    return `---
import CvPageShell from '../components/cv/CvPageShell.astro';
import { profile } from '../../.local/cv/jobs/${slug}/profile';
---
<CvPageShell cv={profile} templateId="classic" />
`;
}

async function writeStandaloneHtml(page: Page, outputPath: string): Promise<void> {
    const article = await page.locator('#cv-document').evaluate((element) => element.outerHTML);
    const photoHref = path.relative(path.dirname(outputPath), path.join(rootDir, 'public/images/yahor-dubrouski-cv.png'));
    const classicCss = path.relative(path.dirname(outputPath), path.join(rootDir, 'src/components/cv/templates/classic/classic.css'));
    const printCss = path.relative(path.dirname(outputPath), path.join(rootDir, 'src/components/cv/shared/cv-print.css'));
    const frameCss = path.relative(path.dirname(outputPath), path.join(rootDir, 'src/components/cv/shared/cv-preview-frame.css'));

    const html = `<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <title>Yahor Dubrouski — job CV</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Source+Sans+3:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Source+Serif+4:ital,opsz,wght@0,8..60,500;0,8..60,600;0,8..60,700;1,8..60,400&display=swap" rel="stylesheet" />
    <link rel="stylesheet" href="${classicCss}" />
    <link rel="stylesheet" href="${printCss}" />
    <link rel="stylesheet" href="${frameCss}" />
</head>
<body class="cv-print-body">
${article.replace('src="/images/yahor-dubrouski-cv.png"', `src="${photoHref}"`)}
</body>
</html>
`;

    await writeFile(outputPath, html);
}

async function main(): Promise<void> {
    const slug = process.argv[2];
    if (!slug) {
        throw new Error('Pass a job slug. Example: npm run cv:build-job -- alignerr-devops-iac');
    }
    assertSlug(slug);

    const jobDir = path.join(rootDir, '.local/cv/jobs', slug);
    const profilePath = path.join(jobDir, 'profile.ts');
    await readFile(profilePath);

    const loaded = await import(pathToFileURL(profilePath).href);
    if (!loaded.profile?.summary) {
        throw new Error(`${profilePath} must export { profile }`);
    }

    await mkdir(jobDir, { recursive: true });
    await writeFile(previewPagePath, previewPageSource(slug));

    const serverAlreadyRunning = await isReachable(origin);
    const devServer = serverAlreadyRunning ? null : startDevServer();

    try {
        await waitForCv(previewUrl);

        const browser = await chromium.launch({ channel: 'chrome' });
        const page = await browser.newPage();
        await page.emulateMedia({ media: 'print' });
        await page.goto(previewUrl, { waitUntil: 'networkidle' });
        await page.waitForSelector('#cv-document');
        await page.addStyleTag({
            content:
                'html, body, .cv-preview-frame, .cv-pdf-root, .cv-page { background: #fff !important; box-shadow: none !important; }',
        });
        await prepareCvPageForPdf(page);

        const basename = jobCvBasename(loaded.profile as CvDocument);
        const htmlPath = path.join(jobDir, `${basename}.html`);
        const pdfPath = path.join(jobDir, `${basename}.pdf`);
        await writeStandaloneHtml(page, htmlPath);
        await page.pdf({
            path: pdfPath,
            format: 'Letter',
            printBackground: true,
            preferCSSPageSize: false,
            margin: { top: 0, right: 0, bottom: 0, left: 0 },
        });
        await removeStaleExports(jobDir, basename);

        await browser.close();
        console.log(`HTML ${htmlPath}`);
        console.log(`PDF  ${pdfPath}`);
    } finally {
        devServer?.kill('SIGTERM');
        await rm(previewPagePath, { force: true });
    }
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
