import React, { useEffect, useState } from 'react';
import { createPersona, deletePersona, fetchPersonas, Persona } from '../lib/api';
import { Users, Plus, Trash2, Tag, Shield, Globe } from 'lucide-react';

export const PersonaStudio: React.FC = () => {
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  // Form state
  const [newIdentity, setNewIdentity] = useState('');
  const [newName, setNewName] = useState('');
  const [newGroup, setNewGroup] = useState('customers');
  const [newTraits, setNewTraits] = useState('{\n  "plan": "free",\n  "role": "customer",\n  "beta": false\n}');
  const [formError, setFormError] = useState<string | null>(null);

  const loadPersonas = async () => {
    try {
      const data = await fetchPersonas();
      setPersonas(data.personas);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPersonas();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    let parsedTraits: Record<string, string | number | boolean> = {};
    try {
      parsedTraits = JSON.parse(newTraits);
    } catch {
      setFormError('Traits must be valid JSON');
      return;
    }

    try {
      await createPersona({
        identity: newIdentity,
        name: newName,
        group: newGroup,
        traits: parsedTraits
      });
      setShowAddModal(false);
      setNewIdentity('');
      setNewName('');
      loadPersonas();
    } catch (err) {
      setFormError((err as Error).message);
    }
  };

  const handleDelete = async (identity: string) => {
    if (!confirm(`Delete persona "${identity}"?`)) return;
    try {
      await deletePersona(identity);
      loadPersonas();
    } catch (err) {
      alert(`Delete failed: ${(err as Error).message}`);
    }
  };

  if (loading) {
    return <div className="p-8 text-slate-500 text-sm">Loading personas...</div>;
  }

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-[#1f1f2e]">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center space-x-2">
            <Users className="h-5 w-5 text-violet-400" />
            <span>Persona Studio</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Manage test personas representing hypothetical customers with transient trait overlays.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center space-x-2 px-3.5 py-1.5 bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold rounded-md shadow-md transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>New Persona</span>
        </button>
      </div>

      {/* Persona Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {personas.map((p) => (
          <div
            key={p.identity}
            className="p-5 rounded-lg bg-[#12121c] border border-[#1f1f2e] hover:border-[#2b2b3f] transition-all space-y-4 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-white">{p.name}</h3>
                  <code className="text-[11px] text-violet-400 font-mono mt-0.5 block">{p.identity}</code>
                </div>
                {p.group && (
                  <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-[#1a1a28] text-slate-300 border border-[#2b2b3f]">
                    {p.group}
                  </span>
                )}
              </div>

              {/* Trait Chips */}
              <div className="mt-4 space-y-1.5">
                <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">
                  Traits
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(p.traits).map(([key, val]) => (
                    <span
                      key={key}
                      className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#181826] text-slate-300 border border-[#26263a]"
                    >
                      <span className="text-slate-500">{key}:</span> {String(val)}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#1a1a28] flex items-center justify-between text-xs">
              <span className="text-[11px] text-slate-500">Transient (no persist)</span>
              <button
                onClick={() => handleDelete(p.identity)}
                className="text-slate-500 hover:text-red-400 p-1 transition-colors"
                title="Delete persona"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#12121c] border border-[#232338] rounded-lg max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-white">Create Test Persona</h3>
            {formError && <p className="text-xs text-red-400">{formError}</p>}

            <form onSubmit={handleCreate} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-300 mb-1">Identifier</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. enterprise_vip"
                  value={newIdentity}
                  onChange={(e) => setNewIdentity(e.target.value)}
                  className="w-full bg-[#0d0d16] border border-[#232338] rounded px-3 py-2 text-white font-mono focus:border-violet-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1">Display Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Enterprise VIP Customer"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full bg-[#0d0d16] border border-[#232338] rounded px-3 py-2 text-white focus:border-violet-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1">Group</label>
                <input
                  type="text"
                  placeholder="e.g. customers, internal, beta"
                  value={newGroup}
                  onChange={(e) => setNewGroup(e.target.value)}
                  className="w-full bg-[#0d0d16] border border-[#232338] rounded px-3 py-2 text-white focus:border-violet-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1">Traits (JSON)</label>
                <textarea
                  rows={4}
                  required
                  value={newTraits}
                  onChange={(e) => setNewTraits(e.target.value)}
                  className="w-full bg-[#0d0d16] border border-[#232338] rounded px-3 py-2 text-white font-mono focus:border-violet-500 outline-none"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3.5 py-1.5 text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-violet-600 hover:bg-violet-700 text-white rounded font-semibold"
                >
                  Save Persona
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
