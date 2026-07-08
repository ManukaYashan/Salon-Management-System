const fs = require('fs');
let content = fs.readFileSync('src/AdminDashboard.jsx', 'utf8');

const stateInsert = `  const [products, setProducts] = useState([]);

  const fetchProducts = async () => {
    try {
      const res = await fetch('http://localhost:3000/api/products', { headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' } });
      const data = await res.json();
      if (!data.error) setProducts(data);
    } catch (err) {
      console.error('Failed to fetch admin products:', err);
    }
  };

  const handleRestock = async (id, name) => {
    const rawVal = window.prompt(\`How many items of \${name} were received?\`);
    if (rawVal === null || rawVal.trim() === '') return;
    const added_quantity = Number(rawVal);
    
    if (isNaN(added_quantity) || added_quantity <= 0) {
      return alert('Must enter a valid positive number for restock.');
    }

    try {
      const response = await fetch(\`http://localhost:3000/api/admin/products/\${id}/restock\`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' },
        body: JSON.stringify({ added_quantity })
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to restock.');
      }
      // Instantly refresh array
      await fetchProducts();
    } catch(err) {
      alert(\`Restock Error: \${err.message}\`);
    }
  };\n\n`;

content = content.replace('  useEffect(() => {\n    Promise.all([', stateInsert + '  useEffect(() => {\n    fetchProducts();\n    Promise.all([');

const uiInsert = `
            {/* Warehouse & Inventory */}
            <div className="mb-16 mt-16">
              <header className="mb-8 border-b border-slate-200 pb-4">
                <h2 className="text-2xl font-serif text-slate-800">Warehouse & Inventory</h2>
                <p className="text-slate-500 text-sm mt-1">Manage product stock levels and process inbound shipments.</p>
              </header>
              <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {products.map(p => (
                    <div key={p.id} className="border border-slate-200 rounded-2xl p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
                      <div>
                         <h3 className="font-bold text-lg text-slate-800 mb-1">{p.name}</h3>
                         <div className="text-slate-500 font-medium text-sm mb-4">\${(p.price || 0).toFixed(2)}</div>
                         { p.stock_quantity < 10 ? (
                           <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl mb-6 shadow-inner tracking-widest uppercase text-[10px] font-black inline-flex space-x-2 items-center">
                             <svg className="w-4 h-4 text-rose-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                             <span>Low Stock: {p.stock_quantity}</span>
                           </div>
                         ) : (
                           <div className="bg-slate-50 border border-slate-200 text-slate-600 px-4 py-3 rounded-xl mb-6 shadow-inner tracking-widest uppercase text-[10px] font-black inline-block">
                             Current Stock: {p.stock_quantity}
                           </div>
                         )}
                      </div>
                      <button onClick={() => handleRestock(p.id, p.name)} className="w-full bg-[#1A1A1A] text-white py-3.5 rounded-xl uppercase tracking-widest text-[11px] font-bold hover:bg-indigo-600 transition-colors shadow-sm">
                         Restock Items
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
`;

content = content.replace('          </>\n        )}\n      </main>', uiInsert + '\n          </>\n        )}\n      </main>');

fs.writeFileSync('src/AdminDashboard.jsx', content);
