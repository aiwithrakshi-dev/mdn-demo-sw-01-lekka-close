// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import {useQuery,useQueryClient} from '@tanstack/react-query';
import type {User,Firm,WorkspaceData,PeriodData} from '@shared/lekka';
export class ApiFailure extends Error {constructor(public code:string,message:string){super(message);this.name='ApiFailure';}}
export async function api<T>(path:string,body?:unknown,method?:string):Promise<T>{const response=await fetch(`/api/v1${path}`,{method:method??(body===undefined?'GET':'POST'),credentials:'include',headers:{'X-Requested-With':'LekkaClose',...(body instanceof FormData?{}:{'Content-Type':'application/json'})},...(body===undefined?{}:{body:body instanceof FormData?body:JSON.stringify(body)})});const data=await response.json();if(!response.ok)throw new ApiFailure(data.error?.code??'REQUEST_FAILED',data.error?.message??'The request could not be completed. Please try again.');return data as T;}
export function useSession(){return useQuery({queryKey:['session'],queryFn:()=>api<{user:User|null;firm:Firm|null}>('/auth/me'),retry:false,staleTime:60000});}
export function lastMonth(){const d=new Date();d.setMonth(d.getMonth()-1);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;}
export function monthLabel(period:string,short=false){const [y,m]=period.split('-');return new Date(Number(y),Number(m)-1,1).toLocaleDateString('en-IN',{month:short?'short':'long',year:'numeric'});}
export function useWorkspace(period=lastMonth()){return useQuery({queryKey:['workspace',period],queryFn:()=>api<WorkspaceData>(`/workspace?period=${period}`),retry:1});}
export function usePeriod(clientId:string,period:string){return useQuery({queryKey:['period',clientId,period],queryFn:()=>api<PeriodData>(`/clients/${clientId}/periods/${period}`),retry:1,enabled:!!clientId});}
export function useRefresh(){const qc=useQueryClient();return ()=>{void qc.invalidateQueries({queryKey:['workspace']});void qc.invalidateQueries({queryKey:['period']});};}
export function download(path:string){window.open(`/api/v1${path}`,'_blank','noopener,noreferrer');}
