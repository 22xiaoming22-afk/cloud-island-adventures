#!/usr/bin/env node
import {createHash,randomBytes as secureRandomBytes} from 'node:crypto';
import {pathToFileURL} from 'node:url';

export const INVITE_HELP=`Create one private parent invitation, without connecting to a database.

Usage: node scripts/create-parent-invite.mjs [--days 7]
       node scripts/create-parent-invite.mjs --help

--days N  Validity in whole days (1–30). Default: 7.
--help    Show help only; no random invitation is generated.

The parent receives the one-use code on stdout. Paste ONLY the hash-only INSERT
into Supabase Dashboard SQL Editor. Do not commit, share, or log the code/output.
No API key, service_role key, network request, or output file is used.
`;

export function parseInviteArgs(args){
 if(args.length===1&&['--help','-h'].includes(args[0]))return {help:true,days:7};
 if(args.length===0)return {help:false,days:7};
 if(args.length===2&&args[0]==='--days'&&/^[0-9]+$/.test(args[1])){
  const days=Number(args[1]);if(Number.isInteger(days)&&days>=1&&days<=30)return {help:false,days};
 }
 throw Error('Use --help or --days with a whole number from 1 to 30.');
}

// Dependency injection is only for deterministic tests; the CLI always uses
// Node crypto.randomBytes(16), never a password, timestamp, or weak PRNG.
export function createParentInvite({days=7,now=new Date(),randomBytes=secureRandomBytes}={}){
 if(!Number.isInteger(days)||days<1||days>30)throw Error('Invalid invitation validity.');
 const time=now instanceof Date?now.getTime():NaN;if(!Number.isFinite(time))throw Error('Invalid invitation date.');
 const bytes=randomBytes(16);if(!(bytes instanceof Uint8Array)||bytes.byteLength!==16)throw Error('Invitation entropy must be exactly 16 bytes.');
 const code=Buffer.from(bytes).toString('hex'),hash=createHash('sha256').update(code,'utf8').digest('hex');
 return {code,displayCode:code.match(/.{4}/g).join('-'),hash,expiresAt:new Date(time+days*86400000).toISOString()};
}

export function parentInviteSQL(invite){
 if(!invite||!/^[0-9a-f]{64}$/.test(invite.hash)||!Number.isFinite(Date.parse(invite.expiresAt))||new Date(invite.expiresAt).toISOString()!==invite.expiresAt)throw Error('Invalid invitation output.');
 return `insert into private.invite_codes (code_hash, expires_at)\nvalues (pg_catalog.decode('${invite.hash}', 'hex'), '${invite.expiresAt}'::pg_catalog.timestamptz);`;
}

export function runInviteCLI(args,{write=text=>process.stdout.write(text),randomBytes=secureRandomBytes,now=()=>new Date()}={}){
 const options=parseInviteArgs(args);if(options.help){write(INVITE_HELP);return;}
 const invite=createParentInvite({days:options.days,now:now(),randomBytes});
 write(`Parent invitation — keep private; do not commit this output.\n\nCode: ${invite.displayCode}\nExpires (UTC): ${invite.expiresAt}\n\nPaste ONLY this hash-only SQL into Supabase Dashboard SQL Editor:\n\n${parentInviteSQL(invite)}\n`);
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{runInviteCLI(process.argv.slice(2));}catch(error){process.stderr.write(String(error.message)+'\n');process.exitCode=1;}
}
