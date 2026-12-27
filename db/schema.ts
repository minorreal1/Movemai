import {integer,sqliteTable,text,primaryKey,uniqueIndex,index} from 'drizzle-orm/sqlite-core'
export const parties=sqliteTable('parties',{
 id:text('id').primaryKey(), owner:text('owner').notNull(),
 venue:text('venue').notNull(),sport:text('sport').notNull(),
 start:integer('start').notNull(),capacity:integer('capacity').notNull(),
 invite:text('invite').notNull().unique(),expiry:integer('expiry').notNull(),
 locked:integer('locked').notNull().default(0),reported:integer('reported').notNull().default(0)
},t=>[uniqueIndex('one_host_time').on(t.owner,t.start),index('starts').on(t.start)])
export const members=sqliteTable('members',{
 party:text('party').notNull().references(()=>parties.id,{onDelete:'cascade'}),guest:text('guest').notNull()
},t=>[primaryKey({columns:[t.party,t.guest]}),index('membership').on(t.guest)])
export const limits=sqliteTable('limits',{
 actor:text('actor').notNull(),bucket:integer('bucket').notNull(),attempts:integer('attempts').notNull()
},t=>[primaryKey({columns:[t.actor,t.bucket]})])
