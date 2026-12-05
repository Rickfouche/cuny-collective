export type Category = 'notes'|'events'|'community'|'questions'|'opportunities'|'housing'|'resources';
export type Position = { latitude:number; longitude:number };
export type Campus = Position & {id:string; name:string};
export type Pin = Position & {id:string; owner_id:string; author_name:string; title:string; notes:string; course_code:string; campus_id:string|null; category:Category; visibility:'private'|'collective'; created_at:string; updated_at:string};
export type Collection = {id:string; owner_id:string; name:string};
export type Membership = {collection_id:string; pin_id:string};
export type Favorite = {owner_id:string; pin_id:string};
