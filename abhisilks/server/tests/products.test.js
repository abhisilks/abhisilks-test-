// server/tests/products.test.js
const request = require('supertest');
const app     = require('../server');

describe('Product Endpoints', () => {
  // ── GET /api/products ───────────────────────────────────────────────────────
  describe('GET /api/products', () => {
    it('should return 200 with products array and pagination', async () => {
      const res = await request(app).get('/api/products');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('products');
      expect(Array.isArray(res.body.products)).toBe(true);
      expect(res.body).toHaveProperty('total');
      expect(res.body).toHaveProperty('page');
      expect(res.body).toHaveProperty('pages');
    });

    it('should support category filter', async () => {
      const res = await request(app).get('/api/products?category=sarees');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('products');
    });

    it('should support search query', async () => {
      const res = await request(app).get('/api/products?search=silk');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('products');
    });

    it('should support featured filter', async () => {
      const res = await request(app).get('/api/products?featured=true');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('products');
    });

    it('should support pagination', async () => {
      const res = await request(app).get('/api/products?page=1&limit=5');
      expect(res.status).toBe(200);
      expect(res.body.products.length).toBeLessThanOrEqual(5);
    });
  });

  // ── GET /api/products/:id ───────────────────────────────────────────────────
  describe('GET /api/products/:id', () => {
    it('should return 404 for non-existent product', async () => {
      const res = await request(app).get('/api/products/000000000000000000000000');
      expect(res.status).toBe(404);
    });
  });

  // ── POST /api/products — requires admin auth ────────────────────────────────
  describe('POST /api/products', () => {
    it('should return 401 without auth token', async () => {
      const res = await request(app)
        .post('/api/products')
        .send({ title: 'Test', price: 100, category: 'test', stock: 5, imageUrl: 'x' });
      expect(res.status).toBe(401);
    });
  });
});
