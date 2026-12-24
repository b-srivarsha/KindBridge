import {openDatabase,seed} from './db.mjs'
const db=openDatabase();seed(db,process.argv.includes('--reset'));db.close();console.log('Demo database initialized.')
