import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://twrfvwkccvyctoandahe.supabase.co';
const supabaseKey = 'sb_publishable_MPvtl_Q_Vm-HJ4ormlESkw_8EzzMgzx';

export const supabase = createClient(supabaseUrl, supabaseKey);