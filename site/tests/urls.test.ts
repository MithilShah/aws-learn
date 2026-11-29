import { describe, expect, it } from 'vitest';
import { absUrl, joinBase, withBase } from '../src/lib/urls';

describe('joinBase', () => {
  it('joins a base with or without a trailing slash', () => {
    expect(joinBase('/aws-sa-pro/', 'config/')).toBe('/aws-sa-pro/config/');
    expect(joinBase('/aws-sa-pro', 'config/')).toBe('/aws-sa-pro/config/');
  });

  it('strips leading slashes from the path so nothing doubles up', () => {
    expect(joinBase('/aws-sa-pro/', '/config/')).toBe('/aws-sa-pro/config/');
    expect(joinBase('/aws-sa-pro/', '//config/')).toBe('/aws-sa-pro/config/');
  });

  it('returns the base itself (with a trailing slash) for an empty path', () => {
    expect(joinBase('/aws-sa-pro/', '')).toBe('/aws-sa-pro/');
    expect(joinBase('/aws-sa-pro')).toBe('/aws-sa-pro/');
  });

  it('handles nested step paths, hashes and queries', () => {
    expect(joinBase('/aws-sa-pro/', 'config/how-it-works/')).toBe('/aws-sa-pro/config/how-it-works/');
    expect(joinBase('/aws-sa-pro/', 'config/config-rules/#triggers')).toBe('/aws-sa-pro/config/config-rules/#triggers');
    expect(joinBase('/aws-sa-pro/', 'config/?q=rules')).toBe('/aws-sa-pro/config/?q=rules');
  });

  it('preserves the presence or absence of a trailing slash', () => {
    expect(joinBase('/aws-sa-pro/', 'config')).toBe('/aws-sa-pro/config');
    expect(joinBase('/aws-sa-pro/', 'favicon.ico')).toBe('/aws-sa-pro/favicon.ico');
  });

  it('works with a root base', () => {
    expect(joinBase('/', 'config/')).toBe('/config/');
    expect(joinBase('/', '')).toBe('/');
  });
});

describe('withBase (uses astro.config base)', () => {
  it('is configured for /aws-sa-pro/', () => {
    expect(withBase()).toBe('/aws-sa-pro/');
  });

  it('prefixes page and asset paths', () => {
    expect(withBase('config/')).toBe('/aws-sa-pro/config/');
    expect(withBase('/config/how-it-works/')).toBe('/aws-sa-pro/config/how-it-works/');
    expect(withBase('favicon-32.png')).toBe('/aws-sa-pro/favicon-32.png');
  });
});

describe('absUrl', () => {
  it('uses the configured site by default', () => {
    expect(absUrl()).toBe('https://www.studytrails.com/aws-sa-pro/');
    expect(absUrl('config/')).toBe('https://www.studytrails.com/aws-sa-pro/config/');
    expect(absUrl('config/how-it-works/')).toBe('https://www.studytrails.com/aws-sa-pro/config/how-it-works/');
  });

  it('accepts an explicit site, with or without a trailing slash', () => {
    expect(absUrl('config/', 'https://example.com')).toBe('https://example.com/aws-sa-pro/config/');
    expect(absUrl('config/', 'https://example.com/')).toBe('https://example.com/aws-sa-pro/config/');
  });

  it('throws when no site is configured', () => {
    expect(() => absUrl('config/', '')).toThrow(/site/);
  });
});
