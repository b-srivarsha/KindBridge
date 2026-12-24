import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
export function openDatabase(path=process.env.DB_PATH || 'data/kindbridge.sqlite') {
 if(path!==':memory:') mkdirSync(dirname(resolve(path)),{recursive:true})
 const db=new DatabaseSync(path)
 db.exec(`
 PRAGMA foreign_keys=ON;
 CREATE TABLE IF NOT EXISTS organizations(id INTEGER PRIMARY KEY,name TEXT NOT NULL,category TEXT NOT NULL,locality TEXT NOT NULL,lat REAL,lng REAL,description TEXT NOT NULL,status TEXT NOT NULL,review TEXT NOT NULL,updated TEXT NOT NULL,handover TEXT NOT NULL,review_details TEXT,coordinator_role TEXT NOT NULL DEFAULT 'Donation coordinator',response_time TEXT NOT NULL DEFAULT '1–2 working days (demo estimate)');
 CREATE TABLE IF NOT EXISTS requests(id INTEGER PRIMARY KEY,org_id INTEGER NOT NULL REFERENCES organizations(id),item TEXT NOT NULL,category TEXT NOT NULL,quantity INTEGER NOT NULL CHECK(quantity>=0),received INTEGER NOT NULL DEFAULT 0 CHECK(received>=0),reserved INTEGER NOT NULL DEFAULT 0 CHECK(reserved>=0),unit TEXT NOT NULL,conditions TEXT NOT NULL,size TEXT,language TEXT,age TEXT,priority TEXT NOT NULL,deadline TEXT NOT NULL,expiry TEXT NOT NULL,status TEXT NOT NULL,CHECK(received+reserved<=quantity));
 CREATE TABLE IF NOT EXISTS packages(id INTEGER PRIMARY KEY,org_id INTEGER NOT NULL REFERENCES organizations(id),name TEXT NOT NULL,components TEXT NOT NULL,partial INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY,name TEXT NOT NULL,org_id INTEGER NOT NULL REFERENCES organizations(id),date TEXT NOT NULL,time TEXT NOT NULL,location TEXT NOT NULL,items TEXT NOT NULL,restrictions TEXT NOT NULL,instructions TEXT NOT NULL,status TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS offers(id INTEGER PRIMARY KEY,donor_id TEXT NOT NULL DEFAULT 'demo-donor',org_id INTEGER NOT NULL REFERENCES organizations(id),status TEXT NOT NULL,created TEXT NOT NULL,expires TEXT NOT NULL,handover TEXT,scheduled TEXT,collection_point_id INTEGER REFERENCES collection_points(id));
 CREATE TABLE IF NOT EXISTS collection_points(id INTEGER PRIMARY KEY,name TEXT NOT NULL,locality TEXT NOT NULL,lat REAL NOT NULL,lng REAL NOT NULL,status TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS organization_collection_points(org_id INTEGER NOT NULL REFERENCES organizations(id),point_id INTEGER NOT NULL REFERENCES collection_points(id),PRIMARY KEY(org_id,point_id));
 CREATE TABLE IF NOT EXISTS offer_activity(id INTEGER PRIMARY KEY,offer_id INTEGER NOT NULL REFERENCES offers(id),status TEXT NOT NULL,created TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS offer_lines(id INTEGER PRIMARY KEY,offer_id INTEGER NOT NULL REFERENCES offers(id),request_id INTEGER NOT NULL REFERENCES requests(id),item TEXT NOT NULL,quantity INTEGER NOT NULL CHECK(quantity>0),received INTEGER NOT NULL DEFAULT 0 CHECK(received>=0 AND received<=quantity),unit TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS receipts(id INTEGER PRIMARY KEY,offer_id INTEGER NOT NULL REFERENCES offers(id),token TEXT NOT NULL UNIQUE,created TEXT NOT NULL,details TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS applications(id INTEGER PRIMARY KEY,name TEXT NOT NULL,locality TEXT NOT NULL,status TEXT NOT NULL,review_note TEXT);
 CREATE TABLE IF NOT EXISTS reports(id INTEGER PRIMARY KEY,org_id INTEGER REFERENCES organizations(id),reason TEXT NOT NULL,status TEXT NOT NULL,review_note TEXT);
 `)
 const orgColumns=db.prepare('PRAGMA table_info(organizations)').all().map(c=>c.name)
 if(!orgColumns.includes('review_details')) {
  db.exec("ALTER TABLE organizations ADD COLUMN review_details TEXT; ALTER TABLE organizations ADD COLUMN coordinator_role TEXT NOT NULL DEFAULT 'Donation coordinator'; ALTER TABLE organizations ADD COLUMN response_time TEXT NOT NULL DEFAULT '1–2 working days (demo estimate)'")
  db.prepare("UPDATE organizations SET review_details=? WHERE review='Demo reviewed'").run(JSON.stringify({scope:'Fictional listing details and aggregate material requests',by:'KindBridge demo review team',date:day(-2)}))
 }
 if(!db.prepare('PRAGMA table_info(offers)').all().some(c=>c.name==='collection_point_id')) db.exec('ALTER TABLE offers ADD COLUMN collection_point_id INTEGER REFERENCES collection_points(id)')
 if(!db.prepare('PRAGMA table_info(events)').all().some(c=>c.name==='category')) {
  db.exec("ALTER TABLE events ADD COLUMN category TEXT NOT NULL DEFAULT 'other'")
  db.exec("UPDATE events SET category=CASE WHEN lower(name) LIKE '%cloth%' THEN 'clothing' WHEN lower(name) LIKE '%book%' THEN 'books' WHEN lower(name) LIKE '%school%' THEN 'school' WHEN lower(name) LIKE '%paper%' THEN 'paper' ELSE 'other' END")
 }
 if(!db.prepare('PRAGMA table_info(offers)').all().some(c=>c.name==='donor_id')) db.exec("ALTER TABLE offers ADD COLUMN donor_id TEXT NOT NULL DEFAULT 'demo-donor'")
 return db
}
export function transaction(db,fn){db.exec('BEGIN IMMEDIATE');try{const result=fn();db.exec('COMMIT');return result}catch(e){db.exec('ROLLBACK');throw e}}
export const day=(offset=0)=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(Date.now()+offset*86400000))
export function seed(db,reset=false){return transaction(db,()=>{
 if(reset) db.exec('DELETE FROM receipts; DELETE FROM offer_activity; DELETE FROM offer_lines; DELETE FROM offers; DELETE FROM organization_collection_points; DELETE FROM collection_points; DELETE FROM packages; DELETE FROM requests; DELETE FROM events; DELETE FROM applications; DELETE FROM reports; DELETE FROM organizations;')
 if(db.prepare('SELECT count(*) n FROM organizations').get().n) {seedCollectionPoints(db);return}
 const orgs=[
 ['Sakshi Children’s Home','children','Indiranagar',12.9784,77.6408,'A community care organization supporting children with everyday essentials and learning materials.','accepting'],
 ['Aarohan Elder Care','elderly','Jayanagar',12.925,77.5938,'A residential elder care community requesting warm clothing and practical daily-use goods.','accepting'],
 ['Udaan Community Learning','learning','Koramangala',12.9352,77.6245,'A neighborhood learning centre offering after-school reading and learning spaces.','accepting'],
 ['Namma Neighbourhood Trust','ngo','Malleshwaram',13.0035,77.5644,'A local nonprofit coordinating essential goods for community programs.','accepting'],
 ['GreenLoop Paper Collective','recycling','HSR Layout',12.911,77.6388,'A paper collection partner that accepts sorted dry paper for recycling.','accepting'],
 ['Prerna Care Centre','children','Whitefield',12.9698,77.7499,'A fictional care centre supporting shared learning and daily essentials.','paused'],
 ['Saanjh Senior Home','elderly','Basavanagudi',12.9416,77.5733,'A community home for older adults seeking clean, usable household goods.','accepting'],
 ['Vidya Circle Library','learning','Ulsoor',12.981,77.626,'A community library building a multilingual collection for shared use.','accepting']]
 const insert=db.prepare('INSERT INTO organizations(id,name,category,locality,lat,lng,description,status,review,updated,handover) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
 orgs.forEach((o,i)=>insert.run(i+1,...o,'Demo reviewed',day(-2),JSON.stringify(i===4?['Approved collection point']:['Scheduled drop-off','Approved collection point'])))
 db.prepare('UPDATE organizations SET review_details=?').run(JSON.stringify({scope:'Fictional listing details and aggregate material requests',by:'KindBridge demo review team',date:day(-2)}))
 const requests=[
 [1,'Hindi storybooks','books',30,'pieces','Good,Like new',null,'Hindi',null,'High'],
 [1,'School bags','bags',15,'pieces','Good,Like new',null,null,null,'High'],
 [1,'Notebooks','stationery',40,'pieces','New,Like new',null,null,null,'Medium'],
 [1,'Children’s sweaters','clothing',12,'pieces','Good,Like new','Child',null,null,'High'],
 [2,'Adult sweaters','clothing',20,'pieces','Good,Like new','Adult',null,null,'High'],
 [2,'Blankets','bedding',18,'pieces','Good,Like new',null,null,null,'High'],
 [2,'Socks','clothing',24,'pairs','New',null,null,null,'Medium'],
 [3,'English storybooks','books',25,'pieces','Good,Like new',null,'English',null,'High'],
 [3,'Notebooks','stationery',35,'pieces','New,Like new',null,null,null,'Medium'],
 [3,'Pencil boxes','stationery',15,'pieces','Good,Like new',null,null,null,'Medium'],
 [4,'Adult sweaters','clothing',14,'pieces','Good,Like new','Adult',null,null,'Medium'],
 [4,'School bags','bags',12,'pieces','Good,Like new',null,null,null,'High'],
 [4,'Blankets','bedding',10,'pieces','Good,Like new',null,null,null,'High'],
 [5,'Old newspapers','paper',80,'kg','Dry',null,null,null,'Medium'],
 [5,'Office paper','paper',50,'kg','Dry',null,null,null,'Medium'],
 [6,'School bags','bags',10,'pieces','Good,Like new',null,null,null,'High'],
 [7,'Blankets','bedding',16,'pieces','Good,Like new',null,null,null,'High'],
 [7,'Adult sweaters','clothing',10,'pieces','Good,Like new','Adult',null,null,'Medium'],
 [8,'Telugu storybooks','books',22,'pieces','Good,Like new',null,'Telugu',null,'High'],
 [8,'Hindi storybooks','books',12,'pieces','Good,Like new',null,'Hindi',null,'Medium']]
 const r=db.prepare('INSERT INTO requests(org_id,item,category,quantity,unit,conditions,size,language,age,priority,deadline,expiry,status,received,reserved) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,0)')
 requests.forEach((a,i)=>r.run(...a,day(i===19?-3:30),day(i===19?-1:45),i===19?'Expired':'Active',i===0?6:0))
 const seedOffer=Number(db.prepare("INSERT INTO offers(donor_id,org_id,status,created,expires,handover,scheduled) VALUES('seed-donor',1,'Received',?,?,?,?)").run(day(-5),day(-1),'Scheduled drop-off',day(-4)).lastInsertRowid)
 db.prepare('INSERT INTO offer_activity(offer_id,status,created) VALUES(?,?,?)').run(seedOffer,'Submitted',day(-5));db.prepare('INSERT INTO offer_activity(offer_id,status,created) VALUES(?,?,?)').run(seedOffer,'Received',day(-4))
 const seedLine=Number(db.prepare("INSERT INTO offer_lines(offer_id,request_id,item,quantity,received,unit) VALUES(?,1,'Hindi storybooks',6,6,'pieces')").run(seedOffer).lastInsertRowid)
 db.prepare('INSERT INTO receipts(offer_id,token,created,details) VALUES(?,?,?,?)').run(seedOffer,'seed-receipt',day(-4),JSON.stringify([{id:seedLine,quantity:6}]))
 const p=db.prepare('INSERT INTO packages(org_id,name,components,partial) VALUES(?,?,?,?)')
 p.run(1,'School Starter Kit',JSON.stringify([{requestId:2,quantity:1},{requestId:3,quantity:5}]),0)
 p.run(2,'Winter Care Kit',JSON.stringify([{requestId:6,quantity:1},{requestId:5,quantity:1},{requestId:7,quantity:2}]),1)
 const ev=db.prepare('INSERT INTO events(name,org_id,date,time,location,items,restrictions,instructions,status) VALUES(?,?,?,?,?,?,?,?,?)')
 ;[['Winter Clothing Drive',2,5,'10:00–13:00','Jayanagar','Adult sweaters, blankets','Clean, usable items','Bring items to the staffed collection desk.'],['Community Book Collection',8,9,'11:00–15:00','Ulsoor','Hindi and Telugu storybooks','No damaged books','Label books by language at the collection desk.'],['School Supplies Drive',1,12,'10:00–14:00','Indiranagar','School bags, notebooks','Notebooks must be new or like new','Arrange a drop-off with the coordinator.'],['Paper Recycling Collection',5,15,'09:00–12:00','HSR Layout','Dry newspapers and office paper','No wet or laminated paper','Separate paper by type for the partner.']].forEach(([n,o,d,t,l,i,r,c])=>ev.run(n,o,day(d),t,l,i,r,c,'Published'))
 db.exec("UPDATE events SET category=CASE WHEN lower(name) LIKE '%cloth%' THEN 'clothing' WHEN lower(name) LIKE '%book%' THEN 'books' WHEN lower(name) LIKE '%school%' THEN 'school' WHEN lower(name) LIKE '%paper%' THEN 'paper' ELSE 'other' END")
 seedCollectionPoints(db)
 db.prepare('INSERT INTO applications(name,locality,status) VALUES(?,?,?)').run('Sutra Learning Collective','Bengaluru','Pending')
 db.prepare('INSERT INTO reports(org_id,reason,status) VALUES(?,?,?)').run(4,'Demo listing update requested','Pending')
})}

// Only explicitly listed fictional collection points are available for routing.
function seedCollectionPoints(db){
 if(db.prepare('SELECT count(*) n FROM collection_points').get().n) return
 const points=[
  ['Indiranagar community desk','Indiranagar',12.9784,77.6408,['Sakshi Children’s Home','Vidya Circle Library']],
  ['Jayanagar community desk','Jayanagar',12.925,77.5938,['Aarohan Elder Care','Saanjh Senior Home']],
  ['HSR paper collection desk','HSR Layout',12.911,77.6388,['GreenLoop Paper Collective']]
 ]
 for(const [name,locality,lat,lng,organizations] of points){
  const id=Number(db.prepare("INSERT INTO collection_points(name,locality,lat,lng,status) VALUES(?,?,?,?,'Confirmed')").run(name,locality,lat,lng).lastInsertRowid)
  for(const org of organizations){const o=db.prepare('SELECT id FROM organizations WHERE name=?').get(org);if(o)db.prepare('INSERT INTO organization_collection_points VALUES(?,?)').run(o.id,id)}
 }
}
