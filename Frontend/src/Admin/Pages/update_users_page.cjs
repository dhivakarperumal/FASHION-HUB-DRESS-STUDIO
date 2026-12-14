const fs = require('fs');

const filePath = 'd:/Q Techx Projects/Webs/Saree_Web_Sites/frontend/src/Admin/Pages/Users.jsx';
let code = fs.readFileSync(filePath, 'utf-8');

const returnStart = code.indexOf('    return (');
if (returnStart === -1) {
    console.log("Could not find return statement");
    process.exit(1);
}

const newUi = `    return (
        <div className="bg-[var(--brand-surface)] min-h-screen pb-10 font-sans">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
                
                {/* Header & Breadcrumb */}
                <div className="flex flex-col md:flex-row justify-between items-end gap-4 mb-2">
                    <div></div>
                    <div className="flex flex-col items-end gap-3">
                        <div className="text-xs font-semibold text-[var(--brand-muted)] flex items-center gap-2">
                            <span>Dashboard</span>
                            <span className="text-[var(--brand-muted)]">&gt;</span>
                            <span>Customers</span>
                            <span className="text-[var(--brand-muted)]">&gt;</span>
                            <span className="text-[var(--brand-info)] font-bold">All Customers</span>
                        </div>
                        <button
                            onClick={() => { setIsEditing(false); setFormData({ username: "", name: "", email: "", phone: "", role: "user", password: "" }); setIsModalOpen(true); }}
                            className="bg-[var(--brand-info)] hover:bg-[var(--brand-info)] text-[var(--brand-surface)] px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors flex items-center gap-2 shadow-sm shadow-[var(--brand-info)]/20"
                        >
                            <span className="text-lg leading-none mb-0.5">+</span> Add New Customer
                        </button>
                    </div>
                </div>

                {/* Stat Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4">
                    <div className="bg-[var(--brand-surface)] p-5 rounded-xl border border-[var(--brand-surface)] shadow-[0_2px_10px_-4px_rgba(var(--brand-text-rgb), 0.05)] flex items-center gap-4">
                        <div className="w-14 h-14 rounded-full bg-[var(--brand-surface)] text-[var(--brand-info)] flex items-center justify-center shrink-0">
                            <FiUserPlus size={24} />
                        </div>
                        <div>
                            <p className="text-[11px] font-bold text-[var(--brand-text)] mb-0.5">Total Customers</p>
                            <h3 className="text-2xl font-black text-[var(--brand-info)]">1,248</h3>
                            <p className="text-[10px] text-[var(--brand-muted)] font-medium">All registered customers</p>
                        </div>
                    </div>
                    <div className="bg-[var(--brand-surface)] p-5 rounded-xl border border-[var(--brand-surface)] shadow-[0_2px_10px_-4px_rgba(var(--brand-text-rgb), 0.05)] flex items-center gap-4">
                        <div className="w-14 h-14 rounded-full bg-[var(--brand-success)] text-[var(--brand-success)] flex items-center justify-center shrink-0">
                            <FiUserPlus size={24} />
                        </div>
                        <div>
                            <p className="text-[11px] font-bold text-[var(--brand-text)] mb-0.5">Active Customers</p>
                            <h3 className="text-2xl font-black text-[var(--brand-success)]">1,102</h3>
                            <p className="text-[10px] text-[var(--brand-muted)] font-medium">Active accounts</p>
                        </div>
                    </div>
                    <div className="bg-[var(--brand-surface)] p-5 rounded-xl border border-[var(--brand-surface)] shadow-[0_2px_10px_-4px_rgba(var(--brand-text-rgb), 0.05)] flex items-center gap-4">
                        <div className="w-14 h-14 rounded-full bg-[var(--brand-gold)] text-[var(--brand-gold)] flex items-center justify-center shrink-0">
                            <FiUserX size={24} />
                        </div>
                        <div>
                            <p className="text-[11px] font-bold text-[var(--brand-text)] mb-0.5">Inactive Customers</p>
                            <h3 className="text-2xl font-black text-[var(--brand-gold)]">146</h3>
                            <p className="text-[10px] text-[var(--brand-muted)] font-medium">Inactive accounts</p>
                        </div>
                    </div>
                    <div className="bg-[var(--brand-surface)] p-5 rounded-xl border border-[var(--brand-surface)] shadow-[0_2px_10px_-4px_rgba(var(--brand-text-rgb), 0.05)] flex items-center gap-4">
                        <div className="w-14 h-14 rounded-full bg-[var(--brand-info)] text-[var(--brand-info)] flex items-center justify-center shrink-0">
                            <FiUserPlus size={24} />
                        </div>
                        <div>
                            <p className="text-[11px] font-bold text-[var(--brand-text)] mb-0.5">Male Customers</p>
                            <h3 className="text-2xl font-black text-[var(--brand-info)]">542</h3>
                            <p className="text-[10px] text-[var(--brand-muted)] font-medium">43.4% of total</p>
                        </div>
                    </div>
                    <div className="bg-[var(--brand-surface)] p-5 rounded-xl border border-[var(--brand-surface)] shadow-[0_2px_10px_-4px_rgba(var(--brand-text-rgb), 0.05)] flex items-center gap-4">
                        <div className="w-14 h-14 rounded-full bg-[var(--brand-accent)] text-[var(--brand-accent)] flex items-center justify-center shrink-0">
                            <FiUserPlus size={24} />
                        </div>
                        <div>
                            <p className="text-[11px] font-bold text-[var(--brand-text)] mb-0.5">Female Customers</p>
                            <h3 className="text-2xl font-black text-[var(--brand-accent)]">706</h3>
                            <p className="text-[10px] text-[var(--brand-muted)] font-medium">56.6% of total</p>
                        </div>
                    </div>
                </div>

                {/* Filter Bar */}
                <div className="bg-[var(--brand-surface)] rounded-xl border border-[var(--brand-surface)] shadow-sm p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-4 flex-1">
                        <div className="relative w-full md:w-64">
                            <input 
                                type="text" 
                                placeholder="Search by name, email, phone..." 
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-4 pr-10 py-2.5 bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-lg text-[13px] font-medium focus:outline-none focus:border-[var(--brand-info)]"
                            />
                            <FiSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--brand-muted)]" />
                        </div>
                        
                        <div className="relative">
                            <span className="absolute -top-2.5 left-3 bg-[var(--brand-surface)] px-1 text-[10px] font-bold text-[var(--brand-muted)] z-10">Select Status</span>
                            <select 
                                className="w-36 px-4 py-2.5 bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-lg text-[13px] font-medium focus:outline-none focus:border-[var(--brand-info)] appearance-none"
                            >
                                <option>All Status</option>
                                <option>Active</option>
                                <option>Inactive</option>
                            </select>
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[var(--brand-muted)] text-[10px]">▼</span>
                        </div>

                        <div className="relative">
                            <span className="absolute -top-2.5 left-3 bg-[var(--brand-surface)] px-1 text-[10px] font-bold text-[var(--brand-muted)] z-10">Select Gender</span>
                            <select 
                                className="w-36 px-4 py-2.5 bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-lg text-[13px] font-medium focus:outline-none focus:border-[var(--brand-info)] appearance-none"
                            >
                                <option>All Gender</option>
                                <option>Female</option>
                                <option>Male</option>
                            </select>
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[var(--brand-muted)] text-[10px]">▼</span>
                        </div>

                        <div className="relative">
                            <span className="absolute -top-2.5 left-3 bg-[var(--brand-surface)] px-1 text-[10px] font-bold text-[var(--brand-muted)] z-10">Select Date Range</span>
                            <div className="w-44 px-4 py-2.5 bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-lg text-[13px] font-medium flex items-center justify-between cursor-pointer">
                                <span className="text-[var(--brand-surface)] select-none">Date</span>
                                <FiCalendar className="text-[var(--brand-muted)]" />
                            </div>
                        </div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                        <button className="flex items-center gap-2 px-4 py-2 border border-[var(--brand-info)] text-[var(--brand-info)] font-bold rounded-lg text-[13px] hover:bg-[var(--brand-info)] transition-colors shadow-sm">
                            <FiFilter size={14} /> Filters
                        </button>
                        <button className="flex items-center gap-2 px-4 py-2 border border-[var(--brand-border)] text-[var(--brand-info)] font-bold rounded-lg text-[13px] hover:bg-[var(--brand-surface)] transition-colors shadow-sm">
                            <span className="text-base leading-none">↻</span> Reset
                        </button>
                    </div>
                </div>

                {/* Table */}
                <div className="bg-[var(--brand-surface)] rounded-xl border border-[var(--brand-surface)] shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse whitespace-nowrap">
                            <thead>
                                <tr className="bg-[var(--brand-surface)] border-b border-[var(--brand-surface)] text-[11px] font-black text-[var(--brand-info)] uppercase tracking-wider">
                                    <th className="px-6 py-4 w-12"><input type="checkbox" className="rounded border-[var(--brand-border)] text-[var(--brand-info)] focus:ring-[var(--brand-info)]" /></th>
                                    <th className="px-6 py-4">Customer ID</th>
                                    <th className="px-6 py-4">Customer</th>
                                    <th className="px-6 py-4">Email</th>
                                    <th className="px-6 py-4">Phone</th>
                                    <th className="px-6 py-4">Gender</th>
                                    <th className="px-6 py-4 text-center">Orders</th>
                                    <th className="px-6 py-4">Total Spent</th>
                                    <th className="px-6 py-4 text-center">Status</th>
                                    <th className="px-6 py-4">Joined Date</th>
                                    <th className="px-6 py-4 text-center">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr>
                                        <td colSpan="11" className="px-6 py-10 text-center text-[var(--brand-muted)] text-sm font-semibold">
                                            Loading customers...
                                        </td>
                                    </tr>
                                ) : currentItems.length === 0 ? (
                                    <tr>
                                        <td colSpan="11" className="px-6 py-10 text-center text-[var(--brand-muted)] text-sm font-semibold">
                                            No customers found.
                                        </td>
                                    </tr>
                                ) : (
                                    currentItems.map((user, idx) => {
                                        // Mock missing data for UI matching
                                        const mockGender = (idx % 3 === 0) ? "Male" : "Female";
                                        const mockPhone = user.phone || "+91 98765 4321" + (idx % 10);
                                        const mockOrders = 24 - idx;
                                        const mockSpent = "₹" + (45890 - (idx * 5000)).toLocaleString();
                                        const mockStatus = (idx % 4 === 3) ? "Inactive" : "Active";
                                        
                                        return (
                                            <tr key={user.id} className="border-b border-[var(--brand-surface)] hover:bg-[var(--brand-surface)]/50 transition-colors group">
                                                <td className="px-6 py-4">
                                                    <input type="checkbox" className="rounded border-[var(--brand-border)] text-[var(--brand-info)] focus:ring-[var(--brand-info)]" />
                                                </td>
                                                <td className="px-6 py-4 text-[13px] font-black text-[var(--brand-info)]">
                                                    CUS{1000 + (parseInt(user.id) || idx + 1)}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <img src={user.avatar} alt="avatar" className="w-8 h-8 rounded-full shadow-sm" />
                                                        <span className="text-[13px] font-bold text-[var(--brand-info)]">{user.name}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-[13px] font-semibold text-[var(--brand-info)]">{user.email}</td>
                                                <td className="px-6 py-4 text-[13px] font-semibold text-[var(--brand-muted)]">{mockPhone}</td>
                                                <td className="px-6 py-4">
                                                    <span className={\`px-3 py-1 rounded text-[11px] font-bold \${mockGender === 'Female' ? 'bg-[var(--brand-surface)] text-[var(--brand-danger)]' : 'bg-[var(--brand-surface)] text-[var(--brand-info)]'}\`}>
                                                        {mockGender}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-[13px] text-[var(--brand-text)] font-bold text-center">{mockOrders}</td>
                                                <td className="px-6 py-4 text-[13px] text-[var(--brand-text)] font-bold">{mockSpent}</td>
                                                <td className="px-6 py-4 text-center">
                                                    <span className={\`px-3 py-1 rounded text-[11px] font-bold \${mockStatus === 'Active' ? 'bg-[var(--brand-surface)] text-[var(--brand-primary)]' : 'bg-[var(--brand-surface)] text-[var(--brand-muted)]'}\`}>
                                                        {mockStatus}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="text-[12px] font-bold text-[var(--brand-info)]">{user.joined}</div>
                                                    <div className="text-[11px] text-[var(--brand-muted)] font-medium">10:30 AM</div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center justify-center gap-2">
                                                        <button className="p-1.5 border border-[var(--brand-border)] rounded hover:bg-[var(--brand-surface)] text-[var(--brand-info)] transition-colors shadow-sm">
                                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                                                        </button>
                                                        <button 
                                                            onClick={() => openEditModal(user)}
                                                            className="p-1.5 border border-[var(--brand-border)] rounded hover:bg-[var(--brand-surface)] text-[var(--brand-info)] transition-colors shadow-sm"
                                                        >
                                                            <FiMoreVertical size={14} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        )
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    <div className="px-6 py-4 border-t border-[var(--brand-surface)] flex flex-wrap items-center justify-between gap-4">
                        <p className="text-[13px] font-bold text-[var(--brand-info)]">
                            Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, filteredUsers.length)} of 1,248 customers
                        </p>
                        <div className="flex items-center gap-3">
                            <div className="flex items-center gap-2 border border-[var(--brand-border)] rounded-lg px-3 py-1.5 text-[13px] font-bold text-[var(--brand-info)] shadow-sm">
                                10 per page <span className="text-[var(--brand-muted)] text-[10px] ml-1">▼</span>
                            </div>
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                    disabled={currentPage === 1}
                                    className="w-8 h-8 flex items-center justify-center rounded-lg border border-[var(--brand-border)] text-[var(--brand-muted)] hover:bg-[var(--brand-surface)] disabled:opacity-50 shadow-sm font-bold text-[13px]"
                                >
                                    &lt;
                                </button>
                                {[...Array(Math.min(totalPages || 1, 3))].map((_, i) => (
                                    <button
                                        key={i}
                                        onClick={() => setCurrentPage(i + 1)}
                                        className={\`w-8 h-8 flex items-center justify-center rounded-lg text-[13px] font-bold shadow-sm \${currentPage === i + 1 ? 'bg-[var(--brand-info)] text-[var(--brand-surface)] border border-[var(--brand-info)]' : 'border border-[var(--brand-border)] text-[var(--brand-info)] hover:bg-[var(--brand-surface)]'}\`}
                                    >
                                        {i + 1}
                                    </button>
                                ))}
                                {totalPages > 3 && <span className="w-8 h-8 flex items-center justify-center text-[var(--brand-muted)]">...</span>}
                                {totalPages > 3 && (
                                    <button
                                        onClick={() => setCurrentPage(totalPages)}
                                        className="w-8 h-8 flex items-center justify-center rounded-lg text-[13px] font-bold border border-[var(--brand-border)] text-[var(--brand-info)] hover:bg-[var(--brand-surface)] shadow-sm"
                                    >
                                        125
                                    </button>
                                )}
                                <button
                                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                    disabled={currentPage === totalPages}
                                    className="w-8 h-8 flex items-center justify-center rounded-lg border border-[var(--brand-border)] text-[var(--brand-muted)] hover:bg-[var(--brand-surface)] disabled:opacity-50 shadow-sm font-bold text-[13px]"
                                >
                                    &gt;
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Add/Edit User Modal */}
                {isModalOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--brand-text)]/50 backdrop-blur-sm p-4">
                        <div className="bg-[var(--brand-surface)] rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
                            <div className="flex items-center justify-between p-6 border-b border-[var(--brand-surface)] shrink-0">
                                <div>
                                    <h2 className="text-xl font-bold text-[var(--brand-text)]">{isEditing ? 'Modify Domain Privileges' : 'Register New Customer'}</h2>
                                    <p className="text-xs text-[var(--brand-muted)] mt-1">{isEditing ? \`Updating permissions for ID: \${editUserId}\` : 'Add a new customer to your system'}</p>
                                </div>
                                <button
                                    onClick={() => setIsModalOpen(false)}
                                    className="p-2 text-[var(--brand-muted)] hover:bg-[var(--brand-surface)] rounded-full transition-colors"
                                >
                                    <FiX className="text-xl" />
                                </button>
                            </div>

                            <div className="p-6 overflow-y-auto space-y-4">
                                <div>
                                    <label className="block text-[11px] font-bold text-[var(--brand-muted)] uppercase tracking-widest mb-2">Username *</label>
                                    <input
                                        type="text"
                                        name="username"
                                        value={formData.username}
                                        onChange={handleInputChange}
                                        placeholder="e.g. johndoe"
                                        className="w-full bg-[var(--brand-surface)] border border-[var(--brand-border)] text-[var(--brand-text)] rounded-lg px-4 py-3 focus:outline-none focus:ring-1 focus:ring-[var(--brand-info)] focus:border-[var(--brand-info)] transition-all text-sm font-medium"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-[var(--brand-muted)] uppercase tracking-widest mb-2">Full Name</label>
                                    <input
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleInputChange}
                                        placeholder="e.g. Priya Sharma"
                                        className="w-full bg-[var(--brand-surface)] border border-[var(--brand-border)] text-[var(--brand-text)] rounded-lg px-4 py-3 focus:outline-none focus:ring-1 focus:ring-[var(--brand-info)] focus:border-[var(--brand-info)] transition-all text-sm font-medium"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-[var(--brand-muted)] uppercase tracking-widest mb-2">Email Address *</label>
                                    <input
                                        type="email"
                                        name="email"
                                        value={formData.email}
                                        onChange={handleInputChange}
                                        placeholder="priya.sharma@gmail.com"
                                        className="w-full bg-[var(--brand-surface)] border border-[var(--brand-border)] text-[var(--brand-text)] rounded-lg px-4 py-3 focus:outline-none focus:ring-1 focus:ring-[var(--brand-info)] focus:border-[var(--brand-info)] transition-all text-sm font-medium"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-[var(--brand-muted)] uppercase tracking-widest mb-2">Phone Number</label>
                                    <input
                                        type="text"
                                        name="phone"
                                        value={formData.phone}
                                        onChange={handleInputChange}
                                        placeholder="+91 98765 43210"
                                        className="w-full bg-[var(--brand-surface)] border border-[var(--brand-border)] text-[var(--brand-text)] rounded-lg px-4 py-3 focus:outline-none focus:ring-1 focus:ring-[var(--brand-info)] focus:border-[var(--brand-info)] transition-all text-sm font-medium"
                                    />
                                </div>
                                {!isEditing && (
                                    <div>
                                        <label className="block text-[11px] font-bold text-[var(--brand-muted)] uppercase tracking-widest mb-2">Password *</label>
                                        <input
                                            type="password"
                                            name="password"
                                            value={formData.password}
                                            onChange={handleInputChange}
                                            placeholder="••••••••"
                                            className="w-full bg-[var(--brand-surface)] border border-[var(--brand-border)] text-[var(--brand-text)] rounded-lg px-4 py-3 focus:outline-none focus:ring-1 focus:ring-[var(--brand-info)] focus:border-[var(--brand-info)] transition-all text-sm font-medium"
                                        />
                                    </div>
                                )}
                            </div>

                            <div className="p-6 border-t border-[var(--brand-surface)] shrink-0 flex gap-4">
                                <button
                                    onClick={() => setIsModalOpen(false)}
                                    className="flex-1 px-4 py-2.5 border border-[var(--brand-border)] rounded-lg font-bold text-[var(--brand-muted)] hover:bg-[var(--brand-surface)] transition-colors text-sm"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleSaveUser}
                                    disabled={submitLoading || !formData.username || !formData.email}
                                    className="flex-1 bg-[var(--brand-info)] hover:bg-[var(--brand-info)] disabled:bg-[var(--brand-border)] disabled:cursor-not-allowed text-[var(--brand-surface)] px-4 py-2.5 rounded-lg font-bold transition-colors flex items-center justify-center gap-2 text-sm"
                                >
                                    {submitLoading ? (
                                        <div className="w-4 h-4 border-2 border-[var(--brand-surface)]/30 border-t-white rounded-full animate-spin" />
                                    ) : isEditing ? 'Update Customer' : 'Register Customer'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default Users;
`;

const finalCode = code.substring(0, returnStart) + newUi;
fs.writeFileSync(filePath, finalCode, 'utf-8');
console.log("Updated Users.jsx successfully");
