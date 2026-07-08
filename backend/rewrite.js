const fs = require('fs');
let code = fs.readFileSync('server.js', 'utf8');

// 1. Add middleware
const middlewareStr = `
const requireTenant = (req, res, next) => {
  const salonId = req.headers['x-salon-id'];
  if (!salonId) {
    return res.status(400).json({ error: 'SaaS Firewall: Missing Tenant ID' });
  }
  req.salonId = salonId;
  next();
};

app.use(requireTenant);
`;

code = code.replace(
  /app\.get\('\/api\/health', \(req, res\) => \{\n  res\.json\(\{ status: 'Backend is live and breathing!' \}\);\n\}\);\n/,
  `app.get('/api/health', (req, res) => {\n  res.json({ status: 'Backend is live and breathing!' });\n});\n\n${middlewareStr}\n`
);

function replaceStrict(findStr, replaceStr) {
  if (!code.includes(findStr)) {
     console.error('Failed to find:\\n', findStr);
  }
  code = code.replace(findStr, replaceStr);
}

replaceStrict(
  `.from('services')\n      .select('*')\n      .order('category', { ascending: true });`,
  `.from('services')\n      .select('*')\n      .eq('salon_id', req.salonId)\n      .order('category', { ascending: true });`
);

replaceStrict(
  `.from('user_roles')\n      .select('email')\n      .eq('role', 'stylist');`,
  `.from('user_roles')\n      .select('email')\n      .eq('role', 'stylist')\n      .eq('salon_id', req.salonId);`
);

replaceStrict(
  `.eq('appointment_time', appointment_time)\n      .eq('stylist_email', stylist_email)\n      .neq('status', 'cancelled');`,
  `.eq('appointment_time', appointment_time)\n      .eq('stylist_email', stylist_email)\n      .neq('status', 'cancelled')\n      .eq('salon_id', req.salonId);`
);

replaceStrict(
  `appointment_time,\n        stylist_email\n      }])\n      .select();`,
  `appointment_time,\n        stylist_email,\n        salon_id: req.salonId\n      }])\n      .select();`
);

replaceStrict(
  `duration_minutes\n        )\n      \`)\n      .order('appointment_date', { ascending: true })`,
  `duration_minutes\n        )\n      \`)\n      .eq('salon_id', req.salonId)\n      .order('appointment_date', { ascending: true })`
);

replaceStrict(
  `.update({ status })\n      .eq('id', id)\n      .select();`,
  `.update({ status })\n      .eq('id', id)\n      .eq('salon_id', req.salonId)\n      .select();`
);

replaceStrict(
  `.from('user_roles')\n      .select('role')\n      .eq('email', email);`,
  `.from('user_roles')\n      .select('role')\n      .eq('email', email)\n      .eq('salon_id', req.salonId);`
);

replaceStrict(
  `.from('products')\n      .select('*')\n      .order('category', { ascending: true });`,
  `.from('products')\n      .select('*')\n      .eq('salon_id', req.salonId)\n      .order('category', { ascending: true });`
);

replaceStrict(
  `total_amount,\n        status: 'pending'\n      }])\n      .select()\n      .single();`,
  `total_amount,\n        status: 'pending',\n        salon_id: req.salonId\n      }])\n      .select()\n      .single();`
);

replaceStrict(
  `product_id: item.product_id || item.id, // Fallback to handle raw product shape or explicit ID\n      quantity: item.quantity,\n      price_at_purchase: item.price\n    }));`,
  `product_id: item.product_id || item.id, // Fallback to handle raw product shape or explicit ID\n      quantity: item.quantity,\n      price_at_purchase: item.price,\n      salon_id: req.salonId\n    }));`
);

replaceStrict(
  `duration_minutes\n        )\n      \`)\n      .eq('stylist_email', email)\n      .order('appointment_date', { ascending: true })`,
  `duration_minutes\n        )\n      \`)\n      .eq('stylist_email', email)\n      .eq('salon_id', req.salonId)\n      .order('appointment_date', { ascending: true })`
);

replaceStrict(
  `.update({ status: 'completed' })\n      .eq('id', id)\n      .select()\n      .single();`,
  `.update({ status: 'completed' })\n      .eq('id', id)\n      .eq('salon_id', req.salonId)\n      .select()\n      .single();`
);

replaceStrict(
  `.eq('appointment_date', date)\n      .neq('status', 'cancelled');`,
  `.eq('appointment_date', date)\n      .neq('status', 'cancelled')\n      .eq('salon_id', req.salonId);`
);

replaceStrict(
  `service_id: null,\n      status: 'blocked'\n    }));`,
  `service_id: null,\n      status: 'blocked',\n      salon_id: req.salonId\n    }));`
);

replaceStrict(
  `duration_minutes\n        )\n      \`)\n      .eq('customer_email', email)\n      .order('appointment_date', { ascending: true })`,
  `duration_minutes\n        )\n      \`)\n      .eq('customer_email', email)\n      .eq('salon_id', req.salonId)\n      .order('appointment_date', { ascending: true })`
);

replaceStrict(
  `.from('appointments')\n      .select('status')\n      .eq('id', id)\n      .single();`,
  `.from('appointments')\n      .select('status')\n      .eq('id', id)\n      .eq('salon_id', req.salonId)\n      .single();`
);

replaceStrict(
  `.update({ status: 'cancelled' })\n      .eq('id', id)\n      .select()\n      .single();`,
  `.update({ status: 'cancelled' })\n      .eq('id', id)\n      .eq('salon_id', req.salonId)\n      .select()\n      .single();`
);

replaceStrict(
  `category\n          )\n        )\n      \`)\n      .eq('customer_email', email)\n      .order('created_at', { ascending: false });`,
  `category\n          )\n        )\n      \`)\n      .eq('customer_email', email)\n      .eq('salon_id', req.salonId)\n      .order('created_at', { ascending: false });`
);

replaceStrict(
  `party_size,\n        notes\n      }])\n      .select();`,
  `party_size,\n        notes,\n        salon_id: req.salonId\n      }])\n      .select();`
);

replaceStrict(
  `.from('event_requests')\n      .select('*')\n      .order('created_at', { ascending: false });`,
  `.from('event_requests')\n      .select('*')\n      .eq('salon_id', req.salonId)\n      .order('created_at', { ascending: false });`
);

replaceStrict(
  `.update({ quoted_price, status: 'quoted' })\n      .eq('id', id)\n      .select()\n      .single();`,
  `.update({ quoted_price, status: 'quoted' })\n      .eq('id', id)\n      .eq('salon_id', req.salonId)\n      .select()\n      .single();`
);

replaceStrict(
  `.select('*')\n      .eq('customer_email', email)\n      .order('created_at', { ascending: false });`,
  `.select('*')\n      .eq('customer_email', email)\n      .eq('salon_id', req.salonId)\n      .order('created_at', { ascending: false });`
);

replaceStrict(
  `.from('appointments')\n      .select(\`\n        id,\n        status,\n        services (\n          price\n        )\n      \`)\n      .eq('status', 'completed');`,
  `.from('appointments')\n      .select(\`\n        id,\n        status,\n        services (\n          price\n        )\n      \`)\n      .eq('status', 'completed')\n      .eq('salon_id', req.salonId);`
);

replaceStrict(
  `.from('orders')\n      .select('total_amount');`,
  `.from('orders')\n      .select('total_amount')\n      .eq('salon_id', req.salonId);`
);

replaceStrict(
  `.from('products')\n      .select('*')\n      .lt('stock_quantity', 10);`,
  `.from('products')\n      .select('*')\n      .lt('stock_quantity', 10)\n      .eq('salon_id', req.salonId);`
);

replaceStrict(
  `.insert([{ email, role: 'stylist' }])\n      .select();`,
  `.insert([{ email, role: 'stylist', salon_id: req.salonId }])\n      .select();`
);

replaceStrict(
  `.insert([{ name, price, description, image_url, stock_quantity }])\n      .select();`,
  `.insert([{ name, price, description, image_url, stock_quantity, salon_id: req.salonId }])\n      .select();`
);

fs.writeFileSync('server.js', code);
console.log('Script ran successfully');
