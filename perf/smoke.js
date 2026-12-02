// k6 performance smoke test: a short, light load that fails CI if the API gets slow or starts erroring.
// Run locally with:  k6 run perf/smoke.js   (app must be running on BASE_URL, default http://localhost:3000)
import http from 'k6/http';
import { check, group, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export const options = {
  scenarios: {
    smoke: { executor: 'constant-vus', vus: 10, duration: '30s' },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'], // fewer than 1% of requests fail
    'http_req_duration{name:products}': ['p(95)<200'],
    'http_req_duration{name:create_order}': ['p(95)<400'],
    checks: ['rate>0.99'],
  },
};

export function setup() {
  const res = http.post(`${BASE_URL}/api/login`, JSON.stringify({ username: 'demo_user', password: 'Passw0rd!' }), {
    headers: { 'Content-Type': 'application/json' },
  });
  check(res, { 'login 200': (r) => r.status === 200 });
  return { token: res.json('token') };
}

export default function ({ token }) {
  group('browse', () => {
    const res = http.get(`${BASE_URL}/api/products`, { tags: { name: 'products' } });
    check(res, { 'products 200': (r) => r.status === 200, 'has products': (r) => r.json().length > 0 });
  });

  group('buy and cancel', () => {
    const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
    const body = JSON.stringify({ items: [{ productId: 6, qty: 1 }], shipping: { name: 'Load Test', zip: '10001' } });
    const order = http.post(`${BASE_URL}/api/orders`, body, { headers, tags: { name: 'create_order' } });
    check(order, { 'order 201': (r) => r.status === 201 });
    // Cancel straight away so stock is returned and the test can run as long as needed.
    if (order.status === 201) {
      const cancel = http.del(`${BASE_URL}/api/orders/${order.json('id')}`, null, { headers, tags: { name: 'cancel_order' } });
      check(cancel, { 'cancel 200': (r) => r.status === 200 });
    }
  });

  sleep(0.5);
}
