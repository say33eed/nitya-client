import { Button } from '@/components/button';

export default function SmokePage() {
  return (
    <main className="foundation-preview">
      <p className="eyebrow">everyday needs, simplified.</p>
      <h1>nitya</h1>
      <p className="muted-text">Frontend smoke test</p>
      <section className="surface preview-panel" aria-label="Design system preview">
        <h2>Everyday made better.</h2>
        <p className="muted-text">A preview of our shared colors, controls and typography.</p>
        <div className="preview-actions">
          <Button>Primary</Button>
          <Button variant="accent">Accent</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="destructive">Destructive</Button>
          <Button disabled>Disabled</Button>
        </div>
        <label className="preview-field">
          Example input
          <input className="field" placeholder="Your everyday essentials" />
        </label>
      </section>
    </main>
  );
}
