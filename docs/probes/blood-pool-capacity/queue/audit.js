Hooks.once("init", () => {
    const active = () => JSON.parse(sessionStorage.getItem("bloodFixture") || "null");
    const log = (kind, fields) => {
        if (active()) void window.audit({kind, client:active().session, ...fields});
    };
    log("boot-init",{});
    globalThis.queueAudit = {list:[], async barrier(req) {
        if (!this.armed) return;
        this.armed=false;
        await new Promise(resolve=>{this.release=resolve;log("held",{id:req});});
        this.release=null;
    }};
    Hooks.on("qaBloodQueue",(kind,req,from,state)=>{
        const event={id:req.id,kind,operation:req.kind,value:req.value,from,...state};
        queueAudit.list.push(event);log(kind,event);
    });
    const target = (type,id)=>active() && id===(type==="Actor"?active().actorId:active().poolId);
    const tracked = (type,op) => ["Actor","Item"].includes(type) && op?.updates?.some(d=>target(type,d._id));
    const db=CONFIG.Item.documentClass.database, update=db.update;
    db.update=function(cls,op,...args) {
        if(tracked(cls.documentName,op))log("attempt",{doc:cls.documentName,id:op.qaBloodOrder??null,fields:op.updates.filter(d=>target(cls.documentName,d._id)).map(d=>foundry.utils.flattenObject(d))});
        return update.call(this,cls,op,...args);
    };
    const socket=foundry.helpers.SocketInterface, send=socket.dispatch;
    socket.dispatch=async function(event,r,...args){
        if(event!=="modifyDocument"||r.action!=="update"||!tracked(r.type,r.operation))return send.call(this,event,r,...args);
        const info={id:r.operation.qaBloodOrder??null,doc:r.type,fields:r.operation.updates.filter(d=>target(r.type,d._id)).map(d=>foundry.utils.flattenObject(d))};
        if(r.type==="Item")await queueAudit.barrier(info.id);
        log("send",info);
        const result=await send.call(this,event,r,...args);
        log("ack",info);
        return result;
    };
    Hooks.on("updateItem",(item,data,opts,userId)=>{
        if(target("Item",item.id))log("applied",{author:game.users.get(userId)?.name,id:opts.qaBloodOrder??null,fields:foundry.utils.flattenObject(data)});
    });
});
