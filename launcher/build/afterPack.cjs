// Pone el icono y los datos (nombre, versión, autor) al .exe sin necesitar Windows ni wine
const path = require('path'), fs = require('fs');
exports.default = async function (ctx) {
  if (ctx.electronPlatformName !== 'win32') return;
  const ResEdit = await import('resedit');
  const R = ResEdit.default || ResEdit;
  const name = ctx.packager.appInfo.productFilename, ver = ctx.packager.appInfo.version;
  const exe = path.join(ctx.appOutDir, name + '.exe');
  const res = R.NtExecutableResource.from(R.NtExecutable.from(fs.readFileSync(exe), { ignoreCert: true }));
  const ex = R.NtExecutable.from(fs.readFileSync(exe), { ignoreCert: true }); const rs = R.NtExecutableResource.from(ex);
  const ico = R.Data.IconFile.from(fs.readFileSync(path.join(__dirname, 'icon.ico')));
  R.Resource.IconGroupEntry.replaceIconsForResource(rs.entries, 1, 1033, ico.icons.map(i => i.data));
  const vi = R.Resource.VersionInfo.fromEntries(rs.entries)[0] || R.Resource.VersionInfo.createEmpty();
  const [a, b, c] = ver.split('.').map(Number);
  vi.setFileVersion(a, b, c, 0, 1033); vi.setProductVersion(a, b, c, 0, 1033);
  vi.setStringValues({ lang: 1033, codepage: 1200 }, { ProductName: 'Among Launcher', FileDescription: 'Among Launcher', CompanyName: 'Orlandy.dev', LegalCopyright: '© 2026 Orlandy.dev', OriginalFilename: name + '.exe', InternalName: 'Among Launcher' });
  vi.outputToResourceEntries(rs.entries); rs.outputResource(ex);
  fs.writeFileSync(exe, Buffer.from(ex.generate()));
  console.log('  • icono y datos puestos en', name + '.exe');
};
