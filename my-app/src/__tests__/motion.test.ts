import fs from 'node:fs';
import path from 'node:path';

/** Joe asked for no bouncing: animations ease out smoothly, with no springs. */
describe('motion', () => {
  const roots = ['app', 'src'].map((d) => path.join(__dirname, '..', '..', d));
  const files = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) return e.name === '__tests__' ? [] : files(p);
      return /\.tsx?$/.test(e.name) ? [p] : [];
    });

  it('uses no spring or bouncy animations anywhere in the app', () => {
    const offenders = roots
      .flatMap(files)
      .filter((f) =>
        /withSpring|springify|Easing\.(bounce|elastic|back)|Bounce(In|Out)/.test(fs.readFileSync(f, 'utf8')),
      );
    expect(offenders).toEqual([]);
  });
});
