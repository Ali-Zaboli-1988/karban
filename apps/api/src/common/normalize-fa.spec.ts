import { normalizeFa, searchKey } from './normalize-fa';

describe('normalizeFa', () => {
  it('unifies Arabic yeh/kaf', () => expect(normalizeFa('برنامه‌نويس كارشناس')).toBe(normalizeFa('برنامه‌نویس کارشناس')));
  it('treats half-space and none as equal', () => expect(normalizeFa('نرم‌افزار')).toBe(normalizeFa('نرمافزار')));
  it('searchKey also equals the spaced form', () => expect(searchKey('نرم‌افزار')).toBe(searchKey('نرم افزار')));
  it('converts Persian/Arabic digits to latin', () => expect(normalizeFa('۱۲٣')).toBe('123'));
  it('lowercases latin', () => expect(normalizeFa('React.JS')).toBe('react.js'));
  it('is safe on null/empty', () => { expect(normalizeFa(null)).toBe(''); expect(normalizeFa('')).toBe(''); });
});
