import { build } from 'vite';
import { mkdir, writeFile } from 'node:fs/promises';

// A private, self-contained file that can be opened even without a web server.
async function standalone(input, filename) {
  const bundle = await build({
    configFile: false,
    base: './',
    build: {
      write: false,
      assetsInlineLimit: 100000,
      modulePreload: false,
      rolldownOptions: { input },
    },
  });
  const { output } = bundle;
  const code = output.find((file) => file.type === 'chunk' && file.isEntry).code;
  const css = output.find((file) => file.fileName.endsWith('.css'))?.source;
  const html = output
    .find((file) => file.fileName === input)
    .source.replace(
      /<script type="module"[^>]*><\/script>/,
      () => '<script type="module">' + code.replaceAll('</script', '<\\/script') + '</script>',
    )
    .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + css + '</style>')
    .replace(/<meta property="og:(image|url)"[^>]*>/g, '');
  const linked = html
    .replaceAll('./gallery.html', './Turret-gallery.html')
    .replaceAll('./index.html', './Virus-Siege-II.html');
  await writeFile('dist/' + filename, linked);
}
await mkdir('dist', { recursive: true });
await standalone('index.html', 'Virus-Siege-II.html');
await standalone('gallery.html', 'Turret-gallery.html');
