// Ruby House app settings (live).
// The publishable key is meant to be public; data is protected by Supabase Row Level Security.
// Never put a "secret" / "service_role" key in this file.
window.RUBY_CONFIG = {
  supabaseUrl: "https://lfprgkwndxefkwvyezsj.supabase.co",
  supabaseAnonKey: "sb_publishable_hzzZypgWFnOumwnySDc00g_h2rhKfOL",
  roleEmails: {
    admin: "admin@rubyhouse.app",
    teacher: "teacher@rubyhouse.app",
    leader: "leader@rubyhouse.app"
  }
};
