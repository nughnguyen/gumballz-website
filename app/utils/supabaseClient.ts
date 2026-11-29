import { createClient } from '@supabase/supabase-js'

// Build preview (Vercel) có thể chưa có env Supabase: createClient throw
// "supabaseUrl is required" nếu URL rỗng, làm gãy build lúc prerender
// (VD trang /_not-found import app/admin/layout.tsx -> file này).
// Dùng URL/key placeholder hợp lệ để import không throw; khi có env thật
// thì dùng env, hành vi production không đổi. Query tới placeholder sẽ
// lỗi mạng như khi Supabase không tới được, trang vẫn render skeleton/trống.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co'
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key'

export const supabase = createClient(supabaseUrl, supabaseKey)
