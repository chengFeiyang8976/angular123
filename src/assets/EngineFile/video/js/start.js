
export function VideoStarter(){
    return {
        initVideo:function(param){
            var videoId = param.videoId || "";
            this.canvas = document.getElementById(videoId);
            this.ws_url = 'ws://127.0.0.1:10010/';            
            this.video = this.videoCreate(this.ws_url,this.canvas);
        },
        start:function(param,callback){
            let url = "http://localhost:10011/start?rtsp_url=";
            url +=param.rtsp;
            var that = this;
            this.toGet({ url:url },function(res){
               if(res!=null){
                    if(res.code ===0){
                        //切换成功
                        that.videoDestroy();
                        that.video = that.videoCreate(that.ws_url,that.canvas);
                        console.log("切换成功")
                    }else{
                        //切换失败
                        if(res.code ===1001){
                            console.log("rtsp重复,切换失败")
                        } else{
                            callback(404);
                        }
                    }
               }
                callback(res);
            })
        },
        toGet: function(param,callback){
            param = param||{};
            let url = param.url || "";
            let httpRequest = new XMLHttpRequest();
            httpRequest.open('GET', url, true);
            httpRequest.send();
            httpRequest.onreadystatechange = function () {
                if ( httpRequest.status === 200) {
                    var json = httpRequest.responseText;
                    if(json!=""&&json.length!=0){
                        callback(JSON.parse(json))
                    }else{
                        callback(null)
                    }
                }
            };
        },
        videoCreate:function(ws_url,canvas){
            if(this.video==null){
                return new Video.Player(ws_url, {canvas: canvas})
            }
            return this.video;
        },
        videoDestroy:function(){
            if(this.video!=null){
                this.video.destroy();
                this.video = null;               
            }
        }
    }    
}