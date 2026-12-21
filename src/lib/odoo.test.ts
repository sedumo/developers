import { describe, expect, it } from 'vitest';
import { odooModule } from './odoo.ts';

describe('odooModule', () => {
	const files = odooModule({ document: { path: 'Product label.template' }, printerId: 'p1', data: { values: { lot: 'L"1' } } }, 'https://api.example');
	const model = files.find((f) => f.path.endsWith('stock_picking.py'))?.code ?? '';
	it('has the files an Odoo module needs', () => {
		expect(files.map((f) => f.path)).toEqual([
			'sedumo_print/__manifest__.py',
			'sedumo_print/__init__.py',
			'sedumo_print/models/__init__.py',
			'sedumo_print/models/stock_picking.py',
			'sedumo_print/views/stock_picking_views.xml'
		]);
	});
	it('sends the page’s request with the printer from the system parameters', () => {
		expect(model).toContain('"printerId": printer,');
		expect(model).not.toContain('"p1"');
		expect(model).toContain('"lot": "L\\"1"');
		expect(model).toContain('"https://api.example/print"');
		expect(model).toContain('"onBehalfOf": {"id": str(self.env.user.id), "name": self.env.user.name},');
	});
	it('reads the system parameters on Odoo 20 and older', () => {
		expect(model).toContain('read = params.get_str if hasattr(params, "get_str") else params.get_param');
	});
	it('writes the note for a user without an email address too', () => {
		expect(model).toContain('self.sudo().message_post(');
	});
	it('checks the user’s access before it prints', () => {
		expect(model.indexOf('self.check_access("write")')).toBeGreaterThan(0);
		expect(model.indexOf('self.check_access("write")')).toBeLessThan(model.indexOf('requests.post('));
	});
	it('takes a pasted line break off the token', () => {
		expect(model).toContain('token = (read("sedumo.token") or "").strip()');
	});
	it('leaves out who printed on the page: the Odoo user prints', () => {
		const withWho = odooModule(
			{ document: { path: 'a' }, printerId: 'p1', data: { values: {} }, onBehalfOf: { id: 'web1', name: 'Ana' } },
			'https://api.example'
		).find((f) => f.path.endsWith('stock_picking.py'))?.code;
		expect(withWho).not.toContain('Ana');
	});
});
