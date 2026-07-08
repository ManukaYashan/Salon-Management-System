const fs = require('fs');
let content = fs.readFileSync('src/AdminDashboard.jsx', 'utf8');

// 1. Add activeTab State
content = content.replace(
  "const [error, setError] = useState(null);",
  "const [error, setError] = useState(null);\n  const [activeTab, setActiveTab] = useState('overview');"
);

// 2. Insert horizontal Tabs
const tabsHtml = `
        {/* Horizontal Navigation Tabs */}
        {!loading && !error && (
          <div className="flex space-x-2 border-b border-slate-200 mb-8 overflow-x-auto">
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'appointments', label: 'Appointments' },
              { id: 'inventory', label: 'Warehouse & Inventory' },
              { id: 'add_new', label: 'Add New...' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={\`px-6 py-4 text-sm font-bold uppercase tracking-widest transition-all whitespace-nowrap \${
                  activeTab === tab.id
                    ? 'border-b-2 border-indigo-600 text-indigo-700 bg-indigo-50'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50 border-b-2 border-transparent'
                }\`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}`;

content = content.replace("</header>", "</header>\n" + tabsHtml);

// 3. Overview Wrap
// Starts around `{analytics && (`
content = content.replace(
  "{analytics && (\n              <>\n                <div className=\"mb-4\">",
  "{activeTab === 'overview' && analytics && (\n              <>\n                <div className=\"mb-4\">"
);

// Ends before Master Schedule
// `<div className="mb-12 mt-16">`
content = content.replace(
  "                  </div>\n                </div>\n              </>\n            )}",
  "                  </div>\n                </div>\n              </>\n            )}"
);

// Actually, wait, let's look at the exact HTML blocks for safe string replacing.
// Master schedule block starts with `<div className="mb-12 mt-16">` (wait, I see VIP Event Requests and KPI cards).
fs.writeFileSync('src/AdminDashboard.jsx', content);
