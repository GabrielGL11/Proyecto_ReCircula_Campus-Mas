import type { DbService } from '../db/db.service.js';
import { ImpactoController } from './impacto.controller.js';
import { ImpactoService } from './impacto.service.js';


// Base de datos falsa: solo devuelve las filas que le digamos
function dbFalsa(rows: unknown[]) {
  const query = vi.fn().mockResolvedValue({ rows });
  return { db: { query } as unknown as DbService, query };
}

describe('ImpactoService: panel de impacto (HU-10)', () => {
  // Criterio (a): las cifras coinciden con los registros
  it('devuelve las cifras que entrega la vista v_panel_impacto', async () => {
    const { db, query } = dbFalsa([
      { prestamosCompletados: 12, reparacionesResueltas: 3, recursosReutilizados: 8 },
    ]);

    const panel = await new ImpactoService(db).obtener();

    expect(panel).toEqual({ prestamosCompletados: 12, reparacionesResueltas: 3, recursosReutilizados: 8 });
    expect(query.mock.calls[0][0]).toContain('v_panel_impacto');
  });

  // Criterio (b): sin datos, ceros y no falla
  it('sin filas devuelve ceros y no lanza error', async () => {
    const { db } = dbFalsa([]);
    await expect(new ImpactoService(db).obtener()).resolves.toEqual({
      prestamosCompletados: 0,
      reparacionesResueltas: 0,
      recursosReutilizados: 0,
    });
  });
});

describe('ImpactoController', () => {
  it('devuelve el panel que calcula el servicio (el rol lo exige RolesGuard, ver auth/roles.guard.spec.ts)', async () => {
    const panel = { prestamosCompletados: 1, reparacionesResueltas: 2, recursosReutilizados: 1 };
    const obtener = vi.fn().mockResolvedValue(panel);
    const controlador = new ImpactoController({ obtener } as unknown as ImpactoService);
    await expect(controlador.obtener()).resolves.toEqual(panel);
  });
});
