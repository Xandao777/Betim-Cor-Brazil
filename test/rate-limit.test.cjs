'use strict';
const express=require('express'),request=require('supertest');
const {createLimiters}=require('../server/rate-limit.cjs');
test('production rate limiter blocks excess requests; test runner override is isolated',async()=>{
  const original=process.env.RATE_LIMIT_PUBLIC_GET_MAX;
  try{
    process.env.RATE_LIMIT_PUBLIC_GET_MAX='2';
    const app=express();
    app.get('/public',createLimiters().publicGet,(_req,res)=>res.json({ok:true}));
    await request(app).get('/public').expect(200);
    await request(app).get('/public').expect(200);
    await request(app).get('/public').expect(429);
  } finally {if(original===undefined)delete process.env.RATE_LIMIT_PUBLIC_GET_MAX;else process.env.RATE_LIMIT_PUBLIC_GET_MAX=original;}
});
