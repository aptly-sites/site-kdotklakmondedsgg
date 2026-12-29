const channelId='88355aaa-6920-50d0-be78-f0f8d7f95600';

export async function deliverCalculator({pdf,calculator,title,cardId,board,email,env,post}){
  const name='Copper-Vine-'+calculator+'-estimate.pdf';
  const cardFile=new FormData();
  cardFile.append('file',pdf,name);
  const attached=await fetch('https://core-api.getaptly.com/api/board/'+board+'/'+encodeURIComponent(cardId)+'/file',{
    method:'POST',headers:{'x-token':env.APTLY_API_KEY},body:cardFile
  });
  if(!attached.ok)throw Error('Card attachment '+attached.status);
  const upload=await post('files/upload-url',{attachEntityType:'channel',attachEntityId:channelId,
    contentType:pdf.type,size:pdf.size,extension:'pdf',name});
  const form=new FormData();
  for(const [key,value] of Object.entries(upload.fields))form.append(key,value);
  form.append('file',pdf,name);
  const stored=await fetch(upload.url,{method:'POST',body:form});
  if(!stored.ok)throw Error('Inbox attachment '+stored.status);
  await post('files/upload-complete',{fileId:upload.fileId});
  await post('email/send',{channelId,userId:env.APTLY_CONTACT_USER_ID||'agnhR9MTnaCvRMDr4',
    aptletInstanceId:cardId,to:[{value:email}],attachmentIds:[upload.fileId],failOnCreateNewThread:false,
    subject:'Your Copper Vine estimate: '+title,
    body:'Your '+title+' report is attached. It includes the assumptions you entered and your estimated results. Reply to this email if you would like to discuss your property.<br><br>Copper Vine Property Management'});
}
