import {createClient} from '@supabase/supabase-js';
export function collectiveClient(){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(!url||!key) throw new Error('Configure CUNY Collective Supabase environment variables');
 return createClient(url,key);
}
