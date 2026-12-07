// Shown for sections that are still being rebuilt in React on this branch.
export default function ComingSoon({ title }) {
  return (
    <section className="tab-content animate-fade">
      <div className="bg-dark-900 border border-gold-500/25 rounded-3xl p-10 text-center space-y-3 shadow-xl">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-gold-500/15 text-gold-400 flex items-center justify-center text-2xl"><i className="fa-solid fa-person-digging"></i></div>
        <h2 className="text-lg font-extrabold">{title}</h2>
        <p className="text-sm text-slate-400">Qaybtan waxaa loo dhisayaa React buuxa. · This section is being rebuilt in React.</p>
      </div>
    </section>
  );
}
