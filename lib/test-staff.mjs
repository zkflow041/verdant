// Explicitly requested demo staff. No contacts, payment keys or panel accounts.
export function testStaff(createdAt = new Date().toISOString()) {
  return Array.from({length:50},(_,index)=>{
    const number=String(index+1).padStart(2,'0')
    return {id:`team-test-${number}`,name:`Funcionário Teste ${number}`,whatsapp:'',pixKey:'',roles:['Caixa','Bar','Limpeza','Segurança','Cozinha','Bombeiro'],availability:['Quinta-feira','Sexta-feira','Sábado','Domingo'],source:'test',createdAt}
  })
}
export function missingTestStaff(existing) {
  const ids=new Set(existing.map(row=>row.id))
  return testStaff().filter(row=>!ids.has(row.id))
}
