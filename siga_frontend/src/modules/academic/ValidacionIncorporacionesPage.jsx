import { ShieldCheck } from 'lucide-react';
import { ModuleHero } from '../../shared/ui';
import { IncorporacionesPanel } from './IncorporacionesPanel';

export function ValidacionIncorporacionesPage() {
  return (
    <div className="space-y-5 animate-fade-in">
      <ModuleHero
        eyebrow="Fiscalización Multi-Despacho · MINEDU"
        title="Validación de"
        accent="Incorporaciones Especiales"
        subtitle="Revisión normativa de Secretaría Académica y visto bueno de Dirección para históricos, traslados, convalidaciones y reingresos."
        icon={ShieldCheck}
      />
      <IncorporacionesPanel scope="fiscalizacion" />
    </div>
  );
}
