(function(root){
  'use strict';
  const G=typeof module!=='undefined'?require('./engine.js'):root.SkillGame;
  function create(starter='O'){return {starter,results:[]};}
  function round(match){const s=G.create();s.turn=match.results.length%2?G.other(match.starter):match.starter;return s;}
  function summary(match,state){const results=[...match.results];if(state.winner||state.draw)results.push(state.winner||'draw');const score={O:0,X:0};for(const p of results)if(p!=='draw')score[p]++;return {score,champion:score.O>=2?'O':score.X>=2?'X':null,results};}
  function next(match,state){if(!(state.winner||state.draw)||summary(match,state).champion)return null;const updated={...match,results:[...match.results,state.winner||'draw']};return {match:updated,state:round(updated)};}
  const api={create,round,summary,next};root.SkillMatch=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
