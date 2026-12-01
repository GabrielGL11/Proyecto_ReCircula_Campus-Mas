import { afterEach, describe, expect, it, vi } from 'vitest';
import { validarEntorno } from './entorno.js';

const completo = {
  DATABASE_URL: 'postgresql://usuario:clave@host:5432/postgres',
  SUPABASE_URL: 'https://demo.supabase.co',
  SUPABASE_KEY: 'clave_publishable',
};

describe('validarEntorno', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('acepta la configuración completa', () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect(validarEntorno({ ...completo, PORT: '4200' })).toMatchObject(completo);
  });

  it('nombra las variables que faltan', () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect(() => validarEntorno({ DATABASE_URL: completo.DATABASE_URL })).toThrow(/SUPABASE_URL, SUPABASE_KEY/);
  });

  it('trata una variable vacía como si faltara', () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect(() => validarEntorno({ ...completo, SUPABASE_KEY: '  ' })).toThrow(/SUPABASE_KEY/);
  });

  it('rechaza un puerto que no es válido', () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect(() => validarEntorno({ ...completo, PORT: 'abc' })).toThrow(/PORT/);
    expect(() => validarEntorno({ ...completo, PORT: '70000' })).toThrow(/PORT/);
  });

  it('no exige nada en las pruebas', () => {
    vi.stubEnv('NODE_ENV', 'test');
    expect(validarEntorno({})).toEqual({});
  });
});
